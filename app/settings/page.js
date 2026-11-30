"use client";

import { useState, useEffect } from "react";
import Shell from "@/components/Shell";
import TncView from "@/components/TncView";
import { TncModal, CompanyModal, DefaultPlanModal } from "@/components/modals/TncModal";
import ConfirmModal from "@/components/modals/ConfirmModal";
import Toast from "@/components/Toast";
import { stateOf } from "@/lib/helpers";

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState(null);
  const [orders, setOrders] = useState([]);

  const [tncModal, setTncModal] = useState(null); // { mode, section, index }
  const [companyModal, setCompanyModal] = useState(false);
  const [defaultPlanModal, setDefaultPlanModal] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);
  const [toast, setToast] = useState({ message: "", visible: false });

  const showToast = (message) => {
    setToast({ message, visible: true });
    setTimeout(() => setToast({ message: "", visible: false }), 4000);
  };

  const currentUser = { id: "demo-me", name: "You (preview)", role: "Preview mode" };

  const loadConfig = async () => {
    try {
      const res = await fetch("/api/config");
      const data = await res.json();
      setConfig(data.config || {});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => setOrders(Object.values(d.orders || {})))
      .catch(() => {});
  }, []);

  const orderList = Array.isArray(orders) ? orders : Object.values(orders || {});
  const delayedCount = orderList.filter((o) => stateOf(o) === "od").length;

  const handleSaveTnc = async (sectionData) => {
    const list = [...(config?.tnc || [])];
    if (tncModal?.mode === "edit" && tncModal.index != null) {
      list[tncModal.index] = sectionData;
    } else {
      list.push(sectionData);
    }

    try {
      const res = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tnc: list }),
      });
      const result = await res.json();
      if (result.success) {
        setConfig(result.config);
        setTncModal(null);
        showToast("T&C library updated.");
      }
    } catch {
      showToast("Failed to save T&C section.");
    }
  };

  const handleDeleteTnc = (index) => {
    const list = (config?.tnc || []).filter((_, i) => i !== index);
    setConfirmModal({
      title: "Delete T&C section",
      message: "Are you sure you want to delete this standard section from the library?",
      onConfirm: async () => {
        try {
          const res = await fetch("/api/config", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tnc: list }),
          });
          const result = await res.json();
          if (result.success) {
            setConfig(result.config);
            setConfirmModal(null);
            showToast("T&C section deleted.");
          }
        } catch {
          showToast("Failed to delete T&C section.");
        }
      },
    });
  };

  const handleSaveCompany = async (companyData) => {
    try {
      const res = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company: companyData }),
      });
      const result = await res.json();
      if (result.success) {
        setConfig(result.config);
        setCompanyModal(false);
        showToast("Company details updated.");
      }
    } catch {
      showToast("Failed to save company details.");
    }
  };

  const handleSaveDefaultPlan = async (daysArray) => {
    try {
      const res = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planDays: daysArray }),
      });
      const result = await res.json();
      if (result.success) {
        setConfig(result.config);
        setDefaultPlanModal(false);
        showToast("Default organization timeline saved.");
      }
    } catch {
      showToast("Failed to save default plan.");
    }
  };

  if (loading) {
    return (
      <div className="layout">
        <aside className="side">
          <div className="logo">
            <span className="mark">W</span>
            <span>Winera<small>Order Desk</small></span>
          </div>
        </aside>
        <div className="mainc">
          <header className="topbar"></header>
          <div className="work">
            <main className="wrap">
              <div className="phead">
                <div><h1>T&amp;C &amp; settings</h1><p>Loading settings…</p></div>
              </div>
              <div className="cards">
                <div className="skel" /><div className="skel" />
              </div>
            </main>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Shell currentUser={currentUser} delayedCount={delayedCount}>
        <TncView
          config={config}
          onAddTnc={() => setTncModal({ mode: "add" })}
          onEditTnc={(section, index) => setTncModal({ mode: "edit", section, index })}
          onDeleteTnc={handleDeleteTnc}
          onEditCompany={() => setCompanyModal(true)}
          onEditDefaultPlan={() => setDefaultPlanModal(true)}
        />
      </Shell>

      {tncModal && (
        <TncModal
          section={tncModal.section}
          onSave={handleSaveTnc}
          onClose={() => setTncModal(null)}
        />
      )}

      {companyModal && (
        <CompanyModal
          company={config?.company}
          onSave={handleSaveCompany}
          onClose={() => setCompanyModal(false)}
        />
      )}

      {defaultPlanModal && (
        <DefaultPlanModal
          defaultPlan={config?.planDays || [2, 2, 3, 30, 30, 2, 2, 25, 5]}
          onSave={handleSaveDefaultPlan}
          onClose={() => setDefaultPlanModal(false)}
        />
      )}

      {confirmModal && (
        <ConfirmModal
          title={confirmModal.title}
          message={confirmModal.message}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal(null)}
        />
      )}

      <Toast toast={toast} />
    </>
  );
}
