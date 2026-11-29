"use client";

import { useState } from "react";
import { DiscoverTab } from "@/components/DiscoverTab";
import { TabBar, type Tab } from "@/components/TabBar";

export default function App() {
  const [tab, setTab] = useState<Tab>("discover");

  return (
    <div className="app">
      <main className="app-main">
        {/* Home is intentionally blank: it stands in for Coy's existing experience. */}
        {tab === "home" ? <section className="home" aria-label="Home" /> : <DiscoverTab />}
      </main>
      <TabBar active={tab} onChange={setTab} />
    </div>
  );
}
