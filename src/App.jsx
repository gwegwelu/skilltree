import React, { useState, useMemo, useEffect } from "react";

/* =========================================================================
   AI-Orchestrated Workflow
   分頁 1：多線技能樹總圖
   分頁 2：AI 流程運作模擬
   所有資料皆在前端資料結構中，方便後續修改。
   ========================================================================= */

const TRACKS = {
  A: { name: "知識工程線", tag: "讓 AI 理解規則與文件", color: "#2563eb" },
  B: { name: "賦能工程線", tag: "讓 AI 可以執行片段任務", color: "#0d9488" },
  C: { name: "任務規格線", tag: "把知識與工具接起來", color: "#7c3aed" },
  D: { name: "流程編排線", tag: "從任務走向條件收斂", color: "#0891b2" },
  E: { name: "治理評估線", tag: "讓 AI 可測、可控、可稽核", color: "#4f46e5" },
  F: { name: "AI UX／工作台線", tag: "讓人能監督 AI", color: "#db2777" },
};
const PHASES = {
  S: { label: "短期（0–12 個月）", short: "短期", color: "#0891b2" },
  M: { label: "中期（1–3 年）", short: "中期", color: "#6366f1" },
  L: { label: "長期（3–5 年）", short: "長期", color: "#0b2545" },
};
const STATUS = {
  owned: { label: "已有基礎", glyph: "●" },
  partial: { label: "部分具備", glyph: "◐" },
  missing: { label: "待建立", glyph: "○" },
};
const TYPES = {
  normal: { label: "一般節點", badge: "" },
  shared: { label: "共用節點", badge: "★" },
  unlock: { label: "合成解鎖節點", badge: "◆" },
};

const POS = {
  A1: [250, 110], A2: [430, 110], A3: [620, 110], A4: [810, 110], A5: [1000, 110], A6: [1200, 110],
  B1: [250, 235], B2: [430, 235], B3: [810, 235], B4: [1000, 235], B5: [1200, 235],
  C1: [250, 360], C2: [430, 360], C3: [620, 360], C4: [810, 360], C5: [1000, 360], C6: [1200, 360],
  D1: [250, 485], D2: [620, 485], D3: [810, 485], D4: [1000, 485], D5: [1200, 485],
  E1: [250, 610], E2: [430, 610], E3: [620, 610], E4: [810, 610], E5: [1000, 610], E6: [1200, 610],
  F1: [250, 735], F2: [810, 735], F3: [1000, 735], F4: [1200, 735],
  FINAL: [1500, 420],
};

const RAW = [
  { id: "A1", track: "A", phase: "S", status: "owned", type: "normal", title: "文件 RAG／QA Pair",
    short: "從文件與 QA Pair 檢索並引用原文作答",
    full: "目前知識工程的基礎能力，讓 AI 可以從紙本辦法、SOP、QA Pair 與文件段落中檢索答案，並產生可引用原文的回答。",
    why: "解決「找得到、答得出、引得準」的問題，是所有任務感知知識服務的基礎。", prereq: [], poc: ["持續優化檢索正確率、引用準確率與使用者回饋機制"] },
  { id: "A2", track: "A", phase: "S", status: "partial", type: "normal", title: "結構化知識資產",
    short: "把文件整理成規則卡、表單卡、情境卡、例外卡",
    full: "將紙本文件整理成更容易被 AI 調用的知識單元，例如規則卡、表單卡、情境卡、例外卡。",
    why: "讓 AI 不只查 chunk，而是能使用具有作業語意的知識資產。", prereq: ["A1"], poc: ["選擇表單使用情境，建立表單卡與情境卡"] },
  { id: "A3", track: "A", phase: "S", status: "missing", type: "shared", title: "任務感知檢索",
    short: "先判斷任務，再決定調用哪類知識",
    full: "先判斷使用者正在做什麼任務，再決定要調用哪類知識。",
    why: "讓知識工程從一般問答升級為依任務情境調用知識。", prereq: ["A2", "C1"], poc: ["針對表單選用、補件說明、主管覆核、新人學習建立任務路由與檢索策略"] },
  { id: "A4", track: "A", phase: "M", status: "missing", type: "shared", title: "Context Selection Policy",
    short: "定義各任務應取用與不應取用的知識",
    full: "定義每種任務應該取用哪些知識、表單、規則、案例，以及哪些資訊不應取用。",
    why: "避免 AI 把不相關資訊塞進上下文，提升回答穩定性與任務適配性。", prereq: ["A3", "C2"], poc: ["建立 5 類任務的上下文選擇規則表"] },
  { id: "A5", track: "A", phase: "M", status: "missing", type: "normal", title: "Context Pack Lite",
    short: "輕量任務上下文包，含案件條件、知識、模板與確認點",
    full: "輕量版任務上下文包，結合人工輸入的案件條件、任務知識、輸出模板與人工確認點。",
    why: "讓 AI 依簡單案件條件產生更貼近作業的結果，不需一開始串接核心系統。", prereq: ["A4", "C3"], poc: ["以表單情境或企業開戶簡化條件建立 Context Pack Lite"] },
  { id: "A6", track: "A", phase: "L", status: "missing", type: "normal", title: "Operational Context Pack",
    short: "作業級上下文包，整合流程、權限、歷程與工具狀態",
    full: "作業級上下文包，整合流程狀態、角色權限、案件歷程、工具可用性與例外狀態。",
    why: "這是 AI 進入流程編排前所需的完整上下文基礎。", prereq: ["A5", "D2", "E3"], poc: ["選擇低風險流程建立半自動上下文整合沙盒"] },

  { id: "B1", track: "B", phase: "S", status: "partial", type: "normal", title: "Prompt／Skill Template",
    short: "把常見任務變成可重複使用的 Prompt 或 Skill",
    full: "將常見任務變成可重複使用的 Prompt 或 Skill，例如資料分組、補件草稿、表單判斷、報告摘要。",
    why: "讓 AI 不再每次從零開始，而是可以調用既有任務模板。", prereq: [], poc: ["盤點胖寶與賦能工程既有 Prompt／Skill"] },
  { id: "B2", track: "B", phase: "S", status: "partial", type: "normal", title: "CUA／RPA／API 片段工具",
    short: "透過 CUA／RPA／API 執行片段任務",
    full: "讓 AI 透過 CUA、RPA 或 API 執行片段任務，例如查詢、擷取、填寫、搬資料。",
    why: "這是未來 AI Workflow 的執行邊緣能力，但不是完整流程編排。", prereq: ["B1"], poc: ["盤點可被任務規格調用的 CUA／RPA／API 片段能力"] },
  { id: "B3", track: "B", phase: "M", status: "missing", type: "shared", title: "Tool Spec 標準化",
    short: "把工具定義成含輸入輸出、權限、風險、留痕的標準規格",
    full: "把每個工具定義成標準規格，包括輸入、輸出、權限、風險、失敗處理與留痕要求。",
    why: "讓片段工具從 demo 升級成可治理、可調用的工具資產。", prereq: ["B2", "C3"], poc: ["為 3 個 CUA／RPA 工具建立 Tool Spec"] },
  { id: "B4", track: "B", phase: "M", status: "missing", type: "shared", title: "Tool／Skill Registry",
    short: "集中管理工具與技能的目錄",
    full: "建立工具與技能目錄，集中管理 CUA、RPA、API、Prompt、表單工具與文件解析工具。",
    why: "讓未來 Orchestrator 可以查詢哪些工具可用、可否調用、需不需要人審。", prereq: ["B3", "C3", "E3"], poc: ["建立 Tool Registry prototype"] },
  { id: "B5", track: "B", phase: "L", status: "missing", type: "normal", title: "Governed Tool Execution",
    short: "在權限、人審、留痕與風控下調用工具",
    full: "成熟的受治理工具執行層，讓 AI 可在權限、人審、留痕與風險控管下調用工具。",
    why: "讓 AI 不只是能做事，而是能安全、可控、可稽核地做事。", prereq: ["B4", "C5", "E5"], poc: ["建立受控工具執行沙盒"] },

  { id: "C1", track: "C", phase: "S", status: "partial", type: "normal", title: "Task Taxonomy",
    short: "定義可被 AI 支援的任務類型",
    full: "定義企業中可被 AI 支援的任務類型，例如表單選用、補件說明、主管覆核、KYC 提醒、資料分組。",
    why: "沒有任務分類，AI 就無法判斷使用者真正要完成什麼。", prereq: [], poc: ["盤點目前知識工程與賦能工程涉及的任務類型"] },
  { id: "C2", track: "C", phase: "S", status: "partial", type: "shared", title: "Task-to-Knowledge／Tool Mapping",
    short: "建立任務與知識、表單、工具、模板的對應",
    full: "建立任務與知識來源、表單、工具、輸出模板之間的對應關係。",
    why: "讓 AI 依任務規格調用正確資源，而不是自由發揮。", prereq: ["C1", "A2", "B1"], poc: ["以表單情境建立 mapping 表"] },
  { id: "C3", track: "C", phase: "S", status: "missing", type: "unlock", title: "AI Task Spec",
    short: "每個 AI 任務的共同規格，串起知識與工具",
    full: "每一個 AI 任務的共同規格，包含任務目的、必要輸入、知識來源、可用工具、輸出格式、可做與不可做事項、人審條件、留痕要求與評估指標。",
    why: "這是知識工程與賦能工程之間的橋，也是未來流程編排的基礎。", prereq: ["A3", "B2", "C1", "E2"], poc: ["建立 3 個 AI Task Spec：表單選用、補件說明、主管覆核"] },
  { id: "C4", track: "C", phase: "M", status: "missing", type: "normal", title: "Structured Output／JSON Schema",
    short: "讓 AI 輸出成結構化結果而非長文字",
    full: "讓 AI 的輸出變成結構化結果，而不是一大段自然語言。",
    why: "讓 AI 輸出可以被系統、工具與流程接續使用。", prereq: ["C3"], poc: ["為表單選用任務建立 JSON output schema"] },
  { id: "C5", track: "C", phase: "M", status: "missing", type: "shared", title: "Action Boundary／Human Review Policy",
    short: "定義 AI 可做、不可做與必須人審的邊界",
    full: "定義 AI 可以做什麼、不能做什麼、哪些情況必須人審。",
    why: "讓 AI 在金融場景中一開始就被放在可治理邊界內。", prereq: ["C3", "E5"], poc: ["建立任務行動邊界表"] },
  { id: "C6", track: "C", phase: "L", status: "missing", type: "normal", title: "Reusable Task Operating Layer",
    short: "可跨流程複用的任務作業層",
    full: "將任務規格、知識、工具、輸出、人審與留痕整合成可跨流程複製的任務作業層。",
    why: "讓未來不同流程不必每次重新開發，而是複用同一套任務作業標準。", prereq: ["C4", "C5", "B4", "E3"], poc: ["從表單選用複製到 KYC 提醒或補件說明"] },

  { id: "D1", track: "D", phase: "S", status: "partial", type: "normal", title: "Task Template",
    short: "任務目的、輸入、輸出、限制與角色的簡化模板",
    full: "定義任務目的、輸入、輸出、限制與角色，是任務規格的簡化前身。",
    why: "為任務標準化與狀態機設計提供基礎。", prereq: [], poc: ["整理賦能工程既有任務模板"] },
  { id: "D2", track: "D", phase: "M", status: "missing", type: "shared", title: "State Machine",
    short: "定義任務狀態、完成、等待、失敗與升級條件",
    full: "定義任務狀態、完成條件、等待條件、失敗條件與升級條件。",
    why: "讓 AI 任務不只是一次回答，而是可以被追蹤狀態與下一步。", prereq: ["C3", "D1"], poc: ["為表單選用或補件說明建立任務狀態機"] },
  { id: "D3", track: "D", phase: "M", status: "missing", type: "normal", title: "Condition Tracking",
    short: "追蹤條件是否滿足、需補件或人審",
    full: "追蹤哪些條件已滿足、哪些未滿足、哪些需補資料或人審。",
    why: "這是從線性流程走向條件收斂式流程的關鍵。", prereq: ["D2"], poc: ["建立條件收斂清單 prototype"] },
  { id: "D4", track: "D", phase: "M", status: "missing", type: "shared", title: "HITL／Exception Queue",
    short: "處理需人工介入的低信心與高風險情境",
    full: "處理低信心、高風險、資料矛盾、工具失敗、權限不明等需要人工介入的情境。",
    why: "讓 AI Workflow 不追求全自動，而是可控地交給人。", prereq: ["C5", "E5", "F2"], poc: ["建立人工覆核佇列 prototype"] },
  { id: "D5", track: "D", phase: "L", status: "missing", type: "unlock", title: "Orchestrator Sandbox",
    short: "整合上下文、工具、規格、狀態機、人審的編排沙盒",
    full: "受控的流程編排沙盒，整合上下文、工具目錄、任務規格、狀態機、人審與留痕。",
    why: "這是真正走向 AI-Orchestrated Workflow 的前置實驗場。", prereq: ["A5", "B4", "C3", "D2", "D4", "E3"], poc: ["建立低風險任務的 Orchestrator sandbox"] },

  { id: "E1", track: "E", phase: "S", status: "owned", type: "normal", title: "RAG Eval",
    short: "評估檢索、引用與忠實度",
    full: "評估檢索段落是否正確、引用來源是否正確、回答是否忠於原文。",
    why: "確保知識工程回答有根據。", prereq: ["A1"], poc: ["建立 RAG 測試題與引用正確率評估"] },
  { id: "E2", track: "E", phase: "S", status: "missing", type: "shared", title: "Task-specific Eval",
    short: "評估任務分類、知識調用與輸出是否正確",
    full: "評估任務分類、知識調用、表單選用、輸出模板與人審提示是否正確。",
    why: "讓 AI 任務能力可以被量化，而不是只靠感覺。", prereq: ["C1", "A3"], poc: ["建立 50 題 task eval golden set"] },
  { id: "E3", track: "E", phase: "M", status: "missing", type: "shared", title: "Trace Logging",
    short: "記錄知識、工具、Prompt／模型版本與人工確認",
    full: "記錄 AI 使用哪些知識、調用哪些工具、使用哪個 Prompt／模型版本、誰做人工確認。",
    why: "讓 AI 做過什麼可以被追蹤、檢查與回放。", prereq: ["C3", "B3"], poc: ["建立任務執行 trace log 格式"] },
  { id: "E4", track: "E", phase: "M", status: "missing", type: "normal", title: "Regression Test",
    short: "更新後確認舊測試不退步",
    full: "更新 Prompt、模型、知識庫或任務模板後，確認舊測試不退步。",
    why: "避免 AI 系統越改越不穩。", prereq: ["E2", "E3"], poc: ["建立版本更新前後的測試集"] },
  { id: "E5", track: "E", phase: "M", status: "partial", type: "shared", title: "AI Audit／Decision Trace",
    short: "記錄判斷理由、依據、人工確認與最終決策",
    full: "記錄 AI 判斷理由、依據文件、工具結果、人工確認、例外處理與最後決策。",
    why: "讓 AI 建議可以被稽核，而不是黑箱輸出。", prereq: ["E3", "C5"], poc: ["將法報數位孿生的雙軌檢核經驗抽象為 AI audit template"] },
  { id: "E6", track: "E", phase: "L", status: "missing", type: "normal", title: "AgentOps／EvalOps",
    short: "管理任務、工具、Prompt、模型與評估營運",
    full: "管理 AI 任務、工具、Prompt、模型、評估結果、錯誤趨勢與使用狀態。",
    why: "讓 AI 從 PoC 變成長期可營運的企業能力。", prereq: ["E4", "E5", "B4"], poc: ["建立 AI 任務營運監控 dashboard"] },

  { id: "F1", track: "F", phase: "S", status: "partial", type: "normal", title: "Task Output UI",
    short: "把 AI 回答呈現成任務結果式輸出",
    full: "將 AI 回答呈現成任務結果式輸出，而不是聊天文字。",
    why: "讓 AI 結果可以直接被作業人員閱讀、採用與覆核。", prereq: ["C4"], poc: ["設計表單選用任務輸出 UI"] },
  { id: "F2", track: "F", phase: "M", status: "missing", type: "normal", title: "Review Queue",
    short: "集中管理需人工覆核的事項",
    full: "集中管理需要人工覆核的事項，例如低信心、資料矛盾、高風險與工具失敗。",
    why: "讓人審不是散在對話裡，而是可管理的待辦。", prereq: ["C5"], poc: ["建立人工覆核清單頁"] },
  { id: "F3", track: "F", phase: "M", status: "missing", type: "shared", title: "Task Cockpit",
    short: "顯示任務狀態、建議、依據、工具與下一步",
    full: "顯示任務狀態、AI 建議、引用依據、已調用工具、待人工確認事項、例外提示與下一步建議。",
    why: "讓人能看懂 AI 目前做到哪裡、卡在哪裡、為什麼這樣建議。", prereq: ["D3", "E5", "F2"], poc: ["建立單一任務 cockpit prototype"] },
  { id: "F4", track: "F", phase: "L", status: "missing", type: "normal", title: "AI Workflow Control Tower",
    short: "監控跨任務與跨流程的 AI 使用",
    full: "監控跨任務與跨流程的 AI 使用情況，例如成功率、採用率、人工介入率、例外率與錯誤類型。",
    why: "讓主管可以管理整個 AI Workflow，而不是只看單一任務。", prereq: ["F3", "E6"], poc: ["建立 AI workflow 管理 dashboard"] },
];

const NODES = RAW.map((n) => ({
  ...n, x: POS[n.id][0], y: POS[n.id][1],
  trackName: TRACKS[n.track].name, phaseLabel: PHASES[n.phase].label,
  statusLabel: STATUS[n.status].label, typeLabel: TYPES[n.type].label,
}));
const FINAL = { id: "FINAL", x: POS.FINAL[0], y: POS.FINAL[1] };
const NODE_MAP = Object.fromEntries(NODES.map((n) => [n.id, n]));

const E = (from, to, type) => ({ from, to, type });
const EDGES = [
  E("A1","A2","main"),E("A2","A3","main"),E("A3","A4","main"),E("A4","A5","main"),E("A5","A6","main"),
  E("B1","B2","main"),E("B2","B3","main"),E("B3","B4","main"),E("B4","B5","main"),
  E("C1","C2","main"),E("C2","C3","main"),E("C3","C4","main"),E("C4","C5","main"),E("C5","C6","main"),
  E("D1","D2","main"),E("D2","D3","main"),E("D3","D4","main"),E("D4","D5","main"),
  E("E1","E2","main"),E("E2","E3","main"),E("E3","E4","main"),E("E4","E5","main"),E("E5","E6","main"),
  E("F1","F2","main"),E("F2","F3","main"),E("F3","F4","main"),
  E("A6","FINAL","convergence"),E("B5","FINAL","convergence"),E("C6","FINAL","convergence"),
  E("D5","FINAL","convergence"),E("E6","FINAL","convergence"),E("F4","FINAL","convergence"),
  E("C1","A3","dependency"),E("C2","A4","dependency"),E("A3","C3","dependency"),E("B2","C3","dependency"),
  E("C1","C3","dependency"),E("E2","C3","dependency"),E("C3","D2","dependency"),E("E3","B4","dependency"),
  E("C3","B4","dependency"),E("C5","D4","dependency"),E("E5","D4","dependency"),E("F2","D4","dependency"),
  E("D3","F3","dependency"),E("E5","F3","dependency"),E("A5","D5","dependency"),E("B4","D5","dependency"),
  E("C3","D5","dependency"),E("D2","D5","dependency"),E("E3","D5","dependency"),
];
const STATUS_MAP = Object.fromEntries(NODES.map((n) => [n.id, n.status]));

/* ========================= 共用小元件 ========================= */
function StatusGlyph({ status, color, cx, cy }) {
  if (status === "owned") return <circle cx={cx} cy={cy} r="5" fill={color} stroke={color} strokeWidth="1.5" />;
  if (status === "partial")
    return (<g><circle cx={cx} cy={cy} r="5" fill="#fff" stroke={color} strokeWidth="1.5" />
      <path d={`M ${cx} ${cy - 5} A 5 5 0 0 1 ${cx} ${cy + 5} Z`} fill={color} /></g>);
  return <circle cx={cx} cy={cy} r="5" fill="#fff" stroke={color} strokeWidth="1.5" />;
}
function edgePath(from, to) {
  const a = from.id === "FINAL" ? FINAL : NODE_MAP[from.id];
  const b = to.id === "FINAL" ? FINAL : NODE_MAP[to.id];
  const x1 = a.x, y1 = a.y, x2 = b.x, y2 = b.y;
  if (Math.abs(y1 - y2) < 1) { const dx = (x2 - x1) * 0.32;
    return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`; }
  const mx = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
}
const FONT = "'Inter','Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif";

/* ===================================================================
   分頁 1：技能樹
   =================================================================== */
const NW = 152, NH = 58, HW = NW / 2, HH = NH / 2;
function SkillTreeView() {
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [trackF, setTrackF] = useState("all");
  const [phaseF, setPhaseF] = useState("all");
  const [typeF, setTypeF] = useState("all");
  const [showUnlock, setShowUnlock] = useState(false);
  const [showMaturity, setShowMaturity] = useState(false);
  const [baseW, setBaseW] = useState(1080);
  const focus = hovered || selected;
  const isActive = (n) =>
    (trackF === "all" || n.track === trackF) &&
    (phaseF === "all" || n.phase === phaseF) &&
    (typeF === "all" || n.type === typeF);
  const connected = useMemo(() => {
    if (!focus) return new Set();
    const s = new Set([focus]);
    EDGES.forEach((e) => { if (e.from === focus) s.add(e.to); if (e.to === focus) s.add(e.from); });
    return s;
  }, [focus]);
  const reset = () => { setSelected(null); setTrackF("all"); setPhaseF("all"); setTypeF("all"); setShowUnlock(false); setShowMaturity(false); };
  const edgeStyleOf = (e) => {
    const aN = e.from === "FINAL" ? null : NODE_MAP[e.from];
    const bN = e.to === "FINAL" ? null : NODE_MAP[e.to];
    const dimmed = !((!aN || isActive(aN)) && (!bN || isActive(bN)));
    const conn = focus && (e.from === focus || e.to === focus);
    let stroke, width, opacity, dash = "0", marker;
    if (e.type === "main") { stroke = TRACKS[e.from[0]].color; width = 2; opacity = 0.45; marker = "url(#mk-main)"; }
    else if (e.type === "dependency") { stroke = "#94a3b8"; width = 1.5; opacity = 0.42; dash = "5 4"; marker = "url(#mk-dep)"; }
    else { stroke = "#1e3a5f"; width = 2.2; opacity = 0.4; marker = "url(#mk-conv)"; }
    const matQ = (e.type === "main" || e.type === "convergence") && (STATUS_MAP[e.from] === "owned" || STATUS_MAP[e.from] === "partial");
    if (conn) { stroke = "#0b2545"; width = 3; opacity = 1; marker = "url(#mk-hi)"; }
    else if (showUnlock && e.type === "dependency") { stroke = "#7c3aed"; width = 2.4; opacity = 0.95; dash = "5 4"; marker = "url(#mk-uk)"; }
    else if (showMaturity && matQ) { stroke = "#059669"; width = 2.6; opacity = 0.95; marker = "url(#mk-mat)"; }
    if (dimmed && !conn) opacity *= 0.1;
    return { stroke, width, opacity, dash, marker };
  };
  const sel = selected ? NODE_MAP[selected] : null;
  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start",
        gap: 16, padding: "16px 22px 12px", borderBottom: "1px solid #e2e8f0" }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#0b2545" }}>多線技能樹總圖</div>
          <div style={{ fontSize: 13, color: "#475569", marginTop: 3 }}>從現有基礎出發，逐步走向以 AI 為主的流程未來</div>
        </div>
        <Legend />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14, padding: "12px 22px",
        borderBottom: "1px solid #eef2f6", background: "#f8fafc" }}>
        <FilterGroup label="技能線" value={trackF} onChange={setTrackF}
          options={[["all", "全部"], ...Object.keys(TRACKS).map((k) => [k, k])]} colorFor={(k) => (k === "all" ? "#0b2545" : TRACKS[k].color)} />
        <FilterGroup label="階段" value={phaseF} onChange={setPhaseF}
          options={[["all", "全部"], ["S", "短期"], ["M", "中期"], ["L", "長期"]]} colorFor={(k) => (k === "all" ? "#0b2545" : PHASES[k].color)} />
        <FilterGroup label="類型" value={typeF} onChange={setTypeF}
          options={[["all", "全部"], ["normal", "一般"], ["shared", "★ 共用"], ["unlock", "◆ 解鎖"]]} colorFor={() => "#0b2545"} />
        <Toggle label="顯示解鎖關係" on={showUnlock} onClick={() => setShowUnlock((v) => !v)} color="#7c3aed" />
        <Toggle label="顯示成熟路徑" on={showMaturity} onClick={() => setShowMaturity((v) => !v)} color="#059669" />
        <div style={{ marginLeft: "auto", display: "flex", gap: 6, alignItems: "center" }}>
          <span style={{ fontSize: 11, color: "#94a3b8" }}>縮放</span>
          {[["小", 920], ["中", 1080], ["大", 1340]].map(([t, w]) => (
            <button key={t} onClick={() => setBaseW(w)} style={{ fontSize: 11, padding: "4px 9px", borderRadius: 6, cursor: "pointer",
              border: "1px solid " + (baseW === w ? "#0b2545" : "#cbd5e1"), background: baseW === w ? "#0b2545" : "#fff", color: baseW === w ? "#fff" : "#475569" }}>{t}</button>
          ))}
          <button onClick={reset} style={{ fontSize: 11, padding: "4px 10px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", color: "#475569", cursor: "pointer" }}>重置</button>
        </div>
      </div>
      <div style={{ position: "relative" }}>
        <div style={{ overflowX: "auto", padding: "2px 4px 8px" }}>
          <div style={{ fontSize: 11.5, color: "#64748b", padding: "2px 10px 6px" }}>點任一節點：右側會滑出詳情，並在「未來流程縮圖」中高亮它對應／支撐的模組；點空白處可關閉。</div>
          <svg viewBox="0 0 1640 800" preserveAspectRatio="xMidYMid meet" onClick={() => setSelected(null)}
            style={{ width: "100%", minWidth: baseW, height: "auto", display: "block", aspectRatio: "1640 / 800" }}>
            <defs>
              {[["mk-main", "#94a3b8"], ["mk-dep", "#94a3b8"], ["mk-conv", "#1e3a5f"], ["mk-hi", "#0b2545"], ["mk-uk", "#7c3aed"], ["mk-mat", "#059669"]].map(([id, c]) => (
                <marker key={id} id={id} markerWidth="9" markerHeight="9" refX="7" refY="3.5" orient="auto" markerUnits="userSpaceOnUse">
                  <path d="M0,0 L7,3.5 L0,7 Z" fill={c} /></marker>))}
              <linearGradient id="finalGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#134074" /><stop offset="100%" stopColor="#0b2545" /></linearGradient>
              <filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#7c3aed" floodOpacity="0.55" /></filter>
              <filter id="finalShadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="6" floodColor="#0b2545" floodOpacity="0.35" /></filter>
            </defs>
            <PhaseBands />
            {Object.keys(TRACKS).map((k, i) => <TrackLabel key={k} k={k} y={110 + i * 125} active={trackF === "all" || trackF === k} />)}
            <g>{EDGES.map((e, i) => { const st = edgeStyleOf(e);
              return <path key={i} d={edgePath({ id: e.from }, { id: e.to })} fill="none" stroke={st.stroke} strokeWidth={st.width} strokeOpacity={st.opacity} strokeDasharray={st.dash} markerEnd={st.marker} strokeLinecap="round" />; })}</g>
            <g>{NODES.map((n) => {
              const active = isActive(n); const color = TRACKS[n.track].color;
              const isFocus = focus === n.id; const isConn = connected.has(n.id);
              const matNode = showMaturity && (n.status === "owned" || n.status === "partial");
              const ring = isFocus ? "#0b2545" : isConn ? "#475569" : matNode ? "#059669" : null;
              const x = n.x - HW, y = n.y - HH;
              const sw = n.status === "owned" ? 2.4 : n.status === "partial" ? 1.7 : 1.3;
              const so = n.status === "owned" ? 0.95 : n.status === "partial" ? 0.7 : 0.5;
              const fo = n.status === "owned" ? 0.14 : n.status === "partial" ? 0.09 : 0.045;
              return (
                <g key={n.id} opacity={active ? 1 : 0.12} style={{ cursor: active ? "pointer" : "default", transition: "opacity .2s" }}
                  onMouseEnter={() => active && setHovered(n.id)} onMouseLeave={() => setHovered(null)}
                  onClick={(ev) => { ev.stopPropagation(); if (active) setSelected(n.id); }}>
                  {ring && <rect x={x - 3} y={y - 3} width={NW + 6} height={NH + 6} rx={14} fill="none" stroke={ring} strokeWidth={isFocus ? 2.4 : 1.6} strokeOpacity={0.9} />}
                  <rect x={x} y={y} width={NW} height={NH} rx={12} fill="#fff" filter={n.type === "unlock" ? "url(#glow)" : undefined} />
                  <rect x={x} y={y} width={NW} height={NH} rx={12} fill={color} fillOpacity={fo} stroke={color} strokeOpacity={so} strokeWidth={sw} strokeDasharray={n.status === "missing" ? "4 3" : "0"} />
                  <StatusGlyph status={n.status} color={color} cx={x + 15} cy={y + 16} />
                  <text x={x + 27} y={y + 20} fontSize="12" fontWeight="700" fill={color}>{n.id}</text>
                  <rect x={x + NW - 30} y={y + 7} width={22} height={15} rx={7.5} fill={PHASES[n.phase].color} />
                  <text x={x + NW - 19} y={y + 18} fontSize="10" fontWeight="700" fill="#fff" textAnchor="middle">{n.phase}</text>
                  {n.type !== "normal" && (<g><circle cx={x + NW - 4} cy={y - 4} r="9" fill={n.type === "unlock" ? "#7c3aed" : "#0b2545"} />
                    <text x={x + NW - 4} y={y - 0.5} fontSize="10" fontWeight="700" fill="#fff" textAnchor="middle">{TYPES[n.type].badge}</text></g>)}
                  <foreignObject x={x + 8} y={y + 24} width={NW - 16} height={NH - 28}>
                    <div style={{ fontSize: 10.5, lineHeight: 1.18, color: "#0f172a", fontWeight: 600, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{n.title}</div>
                  </foreignObject>
                </g>);
            })}</g>
            <g filter="url(#finalShadow)">
              <rect x={FINAL.x - 108} y={FINAL.y - 66} width={216} height={132} rx={16} fill="url(#finalGrad)" />
              <text x={FINAL.x} y={FINAL.y - 30} textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff">以 AI 為主的</text>
              <text x={FINAL.x} y={FINAL.y - 9} textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff">流程未來</text>
              <line x1={FINAL.x - 78} y1={FINAL.y + 4} x2={FINAL.x + 78} y2={FINAL.y + 4} stroke="#3b6ea5" strokeWidth="1" />
              <text x={FINAL.x} y={FINAL.y + 22} textAnchor="middle" fontSize="10.5" fill="#cdddef">AI-Orchestrated Workflow</text>
              <text x={FINAL.x} y={FINAL.y + 38} textAnchor="middle" fontSize="10.5" fill="#cdddef">條件收斂式流程編排</text>
              <text x={FINAL.x} y={FINAL.y + 54} textAnchor="middle" fontSize="10.5" fill="#cdddef">可治理的任務作業層</text>
            </g>
          </svg>
        </div>
        <div style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: 392, maxWidth: "92%", transform: sel ? "translateX(0)" : "translateX(106%)", transition: "transform .32s ease", background: "#fff", borderLeft: "1px solid #e2e8f0", boxShadow: sel ? "-14px 0 30px rgba(15,23,42,.12)" : "none", overflowY: "auto", zIndex: 5 }}>
          <style>{`@keyframes mfpulse{0%,100%{opacity:.4}50%{opacity:1}}@keyframes mfflow{to{stroke-dashoffset:-24}}`}</style>
          <div style={{ padding: 18 }}>{sel && <Detail node={sel} onClose={() => setSelected(null)} />}</div>
        </div>
      </div>
    </div>
  );
}
function PhaseBands() {
  const bands = [{ x: 175, w: 350, label: "短期 S", c: "#0891b2" }, { x: 525, w: 585, label: "中期 M", c: "#6366f1" }, { x: 1110, w: 190, label: "長期 L", c: "#0b2545" }];
  return (<g>{bands.map((b, i) => (<g key={i}>
    <rect x={b.x} y={70} width={b.w} height={700} fill={b.c} fillOpacity={0.03} />
    <line x1={b.x} y1={70} x2={b.x} y2={770} stroke="#e2e8f0" strokeWidth="1" />
    <text x={b.x + 10} y={60} fontSize="13" fontWeight="700" fill={b.c} opacity={0.8}>{b.label}</text></g>))}
    <text x={1500} y={60} fontSize="13" fontWeight="700" fill="#0b2545" textAnchor="middle" opacity={0.85}>最終匯流</text></g>);
}
function TrackLabel({ k, y, active }) {
  const t = TRACKS[k];
  return (<g opacity={active ? 1 : 0.25}>
    <rect x={8} y={y - 30} width={5} height={60} rx={2.5} fill={t.color} />
    <circle cx={28} cy={y - 12} r={11} fill={t.color} />
    <text x={28} y={y - 8} fontSize="12" fontWeight="700" fill="#fff" textAnchor="middle">{k}</text>
    <text x={46} y={y - 8} fontSize="12.5" fontWeight="700" fill="#0b2545">{t.name}</text>
    <foreignObject x={28} y={y + 2} width={150} height={28}><div style={{ fontSize: 10, color: "#64748b", lineHeight: 1.2 }}>{t.tag}</div></foreignObject></g>);
}
function Legend() {
  const item = (g, t) => (<span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5, color: "#475569" }}><span style={{ fontWeight: 700, color: "#0b2545" }}>{g}</span>{t}</span>);
  const Box = ({ title, children }) => (<div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
    <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", letterSpacing: 0.5 }}>{title}</div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>{children}</div></div>);
  return (<div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
    <Box title="時間">{item("S", "短期")}{item("M", "中期")}{item("L", "長期")}</Box>
    <Box title="類型">{item("★", "共用")}{item("◆", "合成解鎖")}</Box>
    <Box title="狀態">{item("●", "已有")}{item("◐", "部分")}{item("○", "待建")}</Box></div>);
}
function FilterGroup({ label, value, onChange, options, colorFor }) {
  return (<div style={{ display: "flex", alignItems: "center", gap: 6 }}>
    <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>{label}</span>
    <div style={{ display: "flex", gap: 4 }}>{options.map(([k, t]) => { const on = value === k; const c = colorFor(k);
      return (<button key={k} onClick={() => onChange(k)} style={{ fontSize: 11, padding: "4px 9px", borderRadius: 6, cursor: "pointer",
        border: "1px solid " + (on ? c : "#d6dde6"), background: on ? c : "#fff", color: on ? "#fff" : "#475569", fontWeight: on ? 700 : 500, transition: "all .15s" }}>{t}</button>); })}</div></div>);
}
function Toggle({ label, on, onClick, color }) {
  return (<button onClick={onClick} style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 11.5, padding: "5px 11px", borderRadius: 20, cursor: "pointer", fontWeight: 600,
    border: "1px solid " + (on ? color : "#d6dde6"), background: on ? color : "#fff", color: on ? "#fff" : "#475569", transition: "all .15s" }}>
    <span style={{ width: 9, height: 9, borderRadius: "50%", background: on ? "#fff" : color, opacity: on ? 1 : 0.5 }} />{label}</button>);
}
function Detail({ node, onClose }) {
  const color = TRACKS[node.track].color;
  const downstream = EDGES.filter((e) => e.from === node.id).map((e) => e.to);
  const related = new Set();
  EDGES.forEach((e) => { if (e.type !== "dependency") return;
    if (e.from === node.id && e.to !== "FINAL" && NODE_MAP[e.to].track !== node.track) related.add(NODE_MAP[e.to].track);
    if (e.to === node.id && NODE_MAP[e.from].track !== node.track) related.add(NODE_MAP[e.from].track); });
  node.prereq.forEach((p) => { const n = NODE_MAP[p]; if (n && n.track !== node.track) related.add(n.track); });
  const Row = ({ label, children }) => (<div style={{ marginBottom: 12 }}>
    <div style={{ fontSize: 10.5, fontWeight: 700, color: "#94a3b8", letterSpacing: 0.4, marginBottom: 3 }}>{label}</div>
    <div style={{ fontSize: 12.5, color: "#1e293b", lineHeight: 1.55 }}>{children}</div></div>);
  const Chip = ({ children, bg, fg }) => (<span style={{ display: "inline-block", fontSize: 10.5, fontWeight: 600, padding: "2px 8px", borderRadius: 6, background: bg, color: fg, marginRight: 6, marginBottom: 4 }}>{children}</span>);

  const fmap = FW_MAP[node.id] || { p: [] };
  const prim = fmap.p || []; const sec = fmap.s || [];
  const modName = (id) => (FW_INFO[id] ? FW_INFO[id].zh : id);
  const modColor = (id) => (id === "ORCH" ? "#0b2545" : (FW_MODULES.find((m) => m.id === id) || {}).color || "#0b2545");

  return (<div>
    <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}>
      <button onClick={onClose} style={{ fontSize: 11.5, fontWeight: 600, color: "#64748b", border: "1px solid #e2e8f0", background: "#fff", borderRadius: 7, padding: "3px 10px", cursor: "pointer" }}>✕ 關閉</button>
    </div>
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
      <span style={{ fontSize: 13, fontWeight: 800, color: "#fff", background: color, padding: "3px 10px", borderRadius: 7 }}>{node.id}</span>
      {node.type !== "normal" && <span style={{ fontSize: 11, fontWeight: 700, color: "#fff", background: node.type === "unlock" ? "#7c3aed" : "#0b2545", padding: "3px 9px", borderRadius: 7 }}>{TYPES[node.type].badge} {TYPES[node.type].label}</span>}
    </div>
    <div style={{ fontSize: 17, fontWeight: 700, color: "#0b2545", marginBottom: 10 }}>{node.title}</div>
    <div style={{ marginBottom: 14 }}>
      <Chip bg="#eef2f8" fg={color}>{node.track}・{node.trackName}</Chip>
      <Chip bg="#eef2f8" fg={PHASES[node.phase].color}>{node.phase}・{node.phaseLabel}</Chip>
      <Chip bg="#eef2f8" fg="#0b2545">{STATUS[node.status].glyph} {node.statusLabel}</Chip>
    </div>
    {node.type === "unlock" && <div style={{ background: "#f3eefe", border: "1px solid #d9c8fb", borderRadius: 9, padding: "10px 12px", fontSize: 12, color: "#5b21b6", lineHeight: 1.55, marginBottom: 14 }}>◆ 這是合成解鎖節點，需要多條技能線同時成熟後才能推進。</div>}
    <Row label="這個節點是什麼">{node.full}</Row>
    <Row label="為什麼重要">{node.why}</Row>
    <Row label="需要的前置能力">{node.prereq.length === 0 ? <span style={{ color: "#64748b" }}>無，屬於既有基礎。</span> : node.prereq.map((p) => { const n = NODE_MAP[p]; return <Chip key={p} bg="#f1f5f9" fg="#0b2545">{p}{n ? "・" + n.title : ""}</Chip>; })}</Row>
    <Row label="解鎖後可以做什麼">{downstream.length === 0 ? <span style={{ color: "#64748b" }}>—</span> : downstream.map((d) => <Chip key={d} bg="#ecfdf5" fg="#047857">{d === "FINAL" ? "→ 匯流到最終節點" : d + "・" + NODE_MAP[d].title}</Chip>)}</Row>
    <Row label="與其他技能線的關係">{related.size === 0 ? <span style={{ color: "#64748b" }}>主要在本技能線內推進。</span> : [...related].map((t) => <Chip key={t} bg="#eef2f8" fg={TRACKS[t].color}>{t}・{TRACKS[t].name}</Chip>)}</Row>
    <Row label="可落地 PoC 或工作項目"><ul style={{ margin: 0, paddingLeft: 18 }}>{node.poc.map((p, i) => <li key={i} style={{ marginBottom: 3 }}>{p}</li>)}</ul></Row>

    {/* 區塊 3：在未來流程中的位置 */}
    <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid #eef2f6" }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#0b2545" }}>在未來流程中的位置</div>
      <div style={{ fontSize: 10.5, color: "#94a3b8", margin: "2px 0 8px" }}>此能力完成後，在 AI-Orchestrated Workflow 中對應／支撐的模組</div>
      <div style={{ border: "1px solid #e6e9f0", borderRadius: 12, background: "#fcfdff", padding: 8 }}>
        <MiniFuture map={fmap} />
      </div>
      <div style={{ marginTop: 8 }}>
        {prim.length > 0 && (<div style={{ marginBottom: 4 }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", marginRight: 6 }}>主要支撐</span>
          {prim.map((id) => <span key={id} style={{ display: "inline-block", fontSize: 10.5, fontWeight: 700, padding: "2px 9px", borderRadius: 6, background: modColor(id), color: "#fff", marginRight: 5, marginBottom: 4 }}>{modName(id)}</span>)}
        </div>)}
        {sec.length > 0 && (<div>
          <span style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", marginRight: 6 }}>次要關聯</span>
          {sec.map((id) => <span key={id} style={{ display: "inline-block", fontSize: 10.5, fontWeight: 600, padding: "2px 9px", borderRadius: 6, background: "#f1f5f9", color: modColor(id), border: "1px solid " + modColor(id) + "44", marginRight: 5, marginBottom: 4 }}>{modName(id)}</span>)}
        </div>)}
      </div>
      {node.type === "shared" && <div style={{ marginTop: 10, fontSize: 11.5, color: "#0e7490", background: "#ecfeff", border: "1px solid #c5ecf3", borderRadius: 8, padding: "8px 10px", lineHeight: 1.55 }}>★ 這是一個共用能力，未來會被多個流程模組共同調用或依賴。</div>}
      {node.type === "unlock" && <div style={{ marginTop: 10, fontSize: 11.5, color: "#5b21b6", background: "#f5f0fe", border: "1px solid #ddccfb", borderRadius: 8, padding: "8px 10px", lineHeight: 1.55 }}>◆ 這是一個合成解鎖能力，通常需要多條技能線的成熟，才能在未來流程中形成關鍵中樞或控制能力。</div>}
    </div>
  </div>);
}
function Intro() {
  return (<div style={{ fontSize: 13, color: "#475569", lineHeight: 1.7 }}>
    <div style={{ fontSize: 15, fontWeight: 700, color: "#0b2545", marginBottom: 10 }}>如何閱讀這張技能樹</div>
    <p style={{ marginTop: 0 }}>六條技能線由左側出發，沿短期 → 中期 → 長期推進，最後全部<b style={{ color: "#0b2545" }}>匯流到「以 AI 為主的流程未來」</b>。</p>
    <ul style={{ paddingLeft: 18 }}>
      <li><b>點選節點</b>：在此顯示完整說明、前置條件與 PoC。</li>
      <li><b>Hover 節點</b>：高亮與它相關的連線與節點。</li>
      <li><b>篩選</b>：可只看某條技能線、某個階段或某類節點。</li>
      <li><b>顯示解鎖關係</b>：高亮所有跨技能線依賴（紫色虛線）。</li>
      <li><b>顯示成熟路徑</b>：高亮目前已具備／部分具備的能力（綠色）。</li></ul>
    <p style={{ color: "#7c3aed", fontWeight: 600 }}>◆ 合成解鎖節點（如 C3、D5）需要多條技能線同時成熟才能推進。</p>
    <p style={{ fontSize: 11.5, color: "#94a3b8" }}>提示：螢幕較窄時可橫向捲動主圖，或用上方「縮放」調整大小。</p></div>);
}

/* ===================================================================
   分頁 2：AI 流程運作模擬
   =================================================================== */
const OX = 280, OY = 250; // Orchestrator 中心
const SIM_MODULES = [
  { id: "KE", name: "Knowledge Engine", zh: "知識工程", fn: "調用辦法、SOP、表單說明、QA Pair", nodes: ["A1", "A2", "A3", "A4"], x: 151, y: 116, color: "#2563eb", activeSteps: [4] },
  { id: "CE", name: "Context Engine", zh: "上下文組裝", fn: "組裝任務、角色、情境、限制、輸出格式", nodes: ["A4", "A5", "C3"], x: 409, y: 116, color: "#0891b2", activeSteps: [2, 3] },
  { id: "TR", name: "Tool Registry", zh: "工具目錄", fn: "選擇可用的 CUA／RPA／API／Prompt 技能", nodes: ["B3", "B4", "B5"], x: 480, y: 250, color: "#0d9488", activeSteps: [] },
  { id: "HITL", name: "HITL Queue", zh: "人審佇列", fn: "低信心、高風險、資料矛盾時交給人", nodes: ["C5", "D4", "F2"], x: 409, y: 384, color: "#db2777", activeSteps: [6, 7] },
  { id: "AUDIT", name: "Audit Trace", zh: "稽核軌跡", fn: "記錄知識引用、工具調用、AI 判斷、人審紀錄", nodes: ["E3", "E5", "E6"], x: 151, y: 384, color: "#4f46e5", activeSteps: [9] },
  { id: "COCKPIT", name: "Task Cockpit", zh: "任務駕駛艙", fn: "讓人看見任務狀態、AI 建議、待確認事項", nodes: ["F2", "F3", "F4"], x: 80, y: 250, color: "#7c3aed", activeSteps: [8, 9] },
];
const SIM_STEPS = [
  { t: "任務進入：使用者提出作業需求", taskIdx: 0, inFlow: true,
    n: "使用者不是進入某一個固定表單畫面，而是提出一個作業目的。AI 先接收任務，準備判斷這次到底要完成什麼。" },
  { t: "任務理解：AI 判斷任務類型與限制", taskIdx: 0,
    n: "AI 先判斷這不是一般問答，而是「表單選用與補件說明」任務，同時讀取任務規格，知道自己可以查知識、產草稿，但不能核准或直接對外發送。" },
  { t: "上下文組裝：整理任務需要的最小充分資訊", taskIdx: 1,
    n: "AI 不需要全量資料，而是根據任務挑選最小充分上下文，包括客戶類型、申請項目、法人股東情境、可做與不可做事項，以及預期輸出格式。" },
  { t: "知識調用：依任務情境檢索正確規則與表單說明", taskIdx: 2,
    n: "AI 不再只是依文字相似度查詢，而是根據任務情境選擇表單、規則與補件相關知識，並保留引用依據。" },
  { t: "初步判斷：AI 形成表單建議與補件理由", taskIdx: 2,
    n: "AI 根據上下文與知識來源產生初步作業輸出，但此時仍不是最終結果。AI 會先檢查是否涉及高風險或需人工確認事項。" },
  { t: "人審判斷：高風險與不確定事項進入 HITL Queue", taskIdx: 4,
    n: "當任務涉及法人股東、授權人設定或規則不確定時，AI 不會自行做最後決定，而是將待確認事項送入人審佇列。" },
  { t: "人機協作：人工確認後，AI 繼續推進任務", taskIdx: 5,
    n: "人類不是每一步都手動作業，而是在關鍵例外與高風險節點進行確認。確認後，AI 根據結果繼續推進任務。" },
  { t: "任務輸出：產生可覆核、可引用、可留痕的結果", taskIdx: 5,
    n: "AI 的輸出不是一段聊天文字，而是結構化任務結果，能讓作業人員覆核、採用或修改。" },
  { t: "稽核留痕：任務完成並形成可追蹤紀錄", taskIdx: 6,
    n: "未來流程不是 AI 自動黑箱完成，而是每一次任務理解、知識調用、工具使用、人審與輸出都可追蹤。這才是可治理的 AI-Orchestrated Workflow。" },
];
const TASK_STATUS = [
  { label: "待理解任務", reached: 1 }, { label: "待組裝上下文", reached: 3 }, { label: "待檢索知識", reached: 4 },
  { label: "待調用工具", reached: null }, { label: "待人審確認", reached: 6 }, { label: "待產出結果", reached: 7 }, { label: "已完成並留痕", reached: 9 },
];
const CONDITIONS = [
  { label: "任務意圖已辨識", ip: 1, done: 2 }, { label: "適用表單已判斷", ip: 4, done: 5 },
  { label: "相關規則已引用", ip: 4, done: 5 }, { label: "補件原因已整理", ip: 4, done: 5 },
  { label: "AI 行動邊界已檢查", ip: 2, done: 3 }, { label: "高風險事項已送人審", nr: 6, done: 7 },
  { label: "補件說明草稿已生成", ip: 8, done: 8 }, { label: "稽核軌跡已保存", ip: 9, done: 9 },
];
const COND_STYLE = {
  notStarted: { bg: "#f1f5f9", fg: "#94a3b8", dot: "#cbd5e1", tag: "未開始" },
  inProgress: { bg: "#eff6ff", fg: "#1d4ed8", dot: "#2563eb", tag: "進行中" },
  done: { bg: "#ecfdf5", fg: "#047857", dot: "#059669", tag: "已完成" },
  needReview: { bg: "#fff7ed", fg: "#c2410c", dot: "#ea580c", tag: "需人審" },
};
function condState(c, step) {
  if (c.done != null && step >= c.done) return "done";
  if (c.nr != null && step >= c.nr) return "needReview";
  if (c.ip != null && step >= c.ip) return "inProgress";
  return "notStarted";
}

function SimView() {
  const [step, setStep] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState("normal");
  const [tip, setTip] = useState(null);

  useEffect(() => {
    if (!playing) return;
    const ms = speed === "slow" ? 3200 : speed === "fast" ? 1100 : 2100;
    const id = setTimeout(() => { setStep((s) => { if (s >= 9) { setPlaying(false); return 9; } return s + 1; }); }, ms);
    return () => clearTimeout(id);
  }, [playing, step, speed]);

  const cur = SIM_STEPS[step - 1];
  const activeModIds = SIM_MODULES.filter((m) => m.activeSteps.includes(step)).map((m) => m.id);
  const visited = (m) => m.activeSteps.some((s) => s <= step);
  const flags = { dataPack: step >= 3, draft: step >= 5, review: step >= 6, reviewDone: step >= 7, cockpit: step >= 8, audit: step >= 9, done: step >= 9 };

  const btn = (label, on, extra) => ({ fontSize: 12.5, fontWeight: 600, padding: "7px 13px", borderRadius: 8, cursor: "pointer",
    border: "1px solid " + (on ? "#0b2545" : "#cbd5e1"), background: on ? "#0b2545" : "#fff", color: on ? "#fff" : "#334155", transition: "all .15s", ...extra });

  return (
    <div>
      <style>{`@keyframes simflow{to{stroke-dashoffset:-28}}@keyframes simpulse{0%,100%{opacity:.35}50%{opacity:1}}`}</style>

      {/* 標題 */}
      <div style={{ padding: "16px 22px 10px", borderBottom: "1px solid #e2e8f0" }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: "#0b2545" }}>AI 流程運作模擬</div>
        <div style={{ fontSize: 13, color: "#475569", marginTop: 3 }}>未來以 AI 為主的流程，實際上是怎麼運作的？條件收斂式流程編排逐步示範。</div>
      </div>

      {/* 控制列 */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: "12px 22px", background: "#f8fafc", borderBottom: "1px solid #eef2f6" }}>
        <button style={btn("", playing)} onClick={() => { if (step >= 9) setStep(1); setPlaying((p) => !p); }}>{playing ? "❙❙ 暫停" : "▶ 播放"}</button>
        <button style={btn("", false)} onClick={() => { setPlaying(false); setStep((s) => Math.max(1, s - 1)); }}>‹ 上一步</button>
        <button style={btn("", false)} onClick={() => { setPlaying(false); setStep((s) => Math.min(9, s + 1)); }}>下一步 ›</button>
        <button style={btn("", false)} onClick={() => { setStep(1); setPlaying(true); }}>↺ 重播</button>
        <div style={{ display: "flex", alignItems: "center", gap: 4, marginLeft: 6 }}>
          <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>速度</span>
          {[["slow", "慢"], ["normal", "正常"], ["fast", "快"]].map(([k, t]) => (
            <button key={k} onClick={() => setSpeed(k)} style={{ fontSize: 11.5, padding: "5px 10px", borderRadius: 7, cursor: "pointer",
              border: "1px solid " + (speed === k ? "#0b2545" : "#cbd5e1"), background: speed === k ? "#0b2545" : "#fff", color: speed === k ? "#fff" : "#475569", fontWeight: speed === k ? 700 : 500 }}>{t}</button>))}
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12, color: "#64748b" }}>步驟 <b style={{ color: "#0b2545" }}>{step}</b> / 9</span>
          <div style={{ width: 130, height: 6, background: "#e2e8f0", borderRadius: 3, overflow: "hidden" }}>
            <div style={{ width: (step / 9 * 100) + "%", height: "100%", background: "#0b2545", transition: "width .4s" }} /></div>
        </div>
      </div>

      {/* 三區式版面 */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "stretch" }}>
        {/* 左：案例 + 任務狀態 */}
        <div style={{ flex: "0 0 270px", minWidth: 250, padding: 16, borderRight: "1px solid #eef2f6" }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: "#94a3b8", letterSpacing: 0.5, marginBottom: 6 }}>案例</div>
          <div style={{ border: "1px solid " + (step >= 1 ? "#0b2545" : "#e2e8f0"), borderRadius: 12, padding: 14, background: step >= 1 ? "#f7fafe" : "#fff", transition: "all .4s", boxShadow: step === 1 ? "0 0 0 3px rgba(11,37,69,.08)" : "none" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#0b2545", marginBottom: 10 }}>企業開戶表單與補件判斷</div>
            {[["客戶類型", "公司戶"], ["申請事項", "新戶開戶 + 網銀服務"], ["目前任務", "判斷應使用表單並產生補件說明"], ["風險提示", "涉及法人股東與授權人設定"]].map(([k, v]) => (
              <div key={k} style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600 }}>{k}</div>
                <div style={{ fontSize: 12.5, color: "#1e293b", lineHeight: 1.4 }}>{v}</div></div>))}
            <div style={{ marginTop: 4, paddingTop: 8, borderTop: "1px dashed #e2e8f0" }}>
              <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, marginBottom: 4 }}>AI 權限</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                <span style={pill("#ecfdf5", "#047857")}>可查知識</span>
                <span style={pill("#ecfdf5", "#047857")}>可產草稿</span>
                <span style={pill("#fef2f2", "#b91c1c")}>不可核准</span>
                <span style={pill("#fef2f2", "#b91c1c")}>不可對外發送</span></div></div>
          </div>

          <div style={{ fontSize: 10.5, fontWeight: 700, color: "#94a3b8", letterSpacing: 0.5, margin: "16px 0 6px" }}>任務狀態</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {TASK_STATUS.map((r, i) => {
              const active = i === cur.taskIdx;
              const doneR = r.reached != null && step > r.reached && !active;
              const skipped = r.reached == null;
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 10px", borderRadius: 8, transition: "all .35s",
                  background: active ? "#0b2545" : doneR ? "#ecfdf5" : "#f8fafc",
                  border: "1px solid " + (active ? "#0b2545" : doneR ? "#bbf7d0" : "#eef2f6"),
                  opacity: skipped ? 0.55 : 1 }}>
                  <span style={{ width: 16, height: 16, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700,
                    background: active ? "#fff" : doneR ? "#059669" : "transparent", color: active ? "#0b2545" : "#fff", border: doneR || active ? "none" : "1.5px solid #cbd5e1" }}>{doneR ? "✓" : ""}</span>
                  <span style={{ fontSize: 12, fontWeight: active ? 700 : 500, color: active ? "#fff" : doneR ? "#047857" : "#64748b" }}>{r.label}</span>
                  {skipped && <span style={{ marginLeft: "auto", fontSize: 9.5, color: "#94a3b8" }}>本案未使用</span>}
                </div>); })}
          </div>
        </div>

        {/* 中：AI Orchestrator 動態核心 */}
        <div style={{ flex: "1 1 480px", minWidth: 340, padding: "10px 6px", position: "relative" }}>
          <svg viewBox="0 0 560 460" preserveAspectRatio="xMidYMid meet" style={{ width: "100%", height: 420, display: "block" }}>
            <defs>
              <linearGradient id="orchGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#134074" /><stop offset="100%" stopColor="#0b2545" /></linearGradient>
              <filter id="simGlow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#2563eb" floodOpacity="0.45" /></filter>
              <marker id="sim-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L6,3.5 L0,7 Z" fill="#0b2545" /></marker>
            </defs>

            {/* 任務進入點 */}
            <g opacity={step >= 1 ? 1 : 0.3} style={{ transition: "opacity .4s" }}>
              <rect x={234} y={16} width={92} height={26} rx={13} fill="#0b2545" />
              <text x={280} y={33} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#fff">任務進入</text>
              <path d={`M 280 42 L 280 ${OY - 44}`} fill="none" stroke="#0b2545" strokeWidth="2"
                strokeDasharray="6 8" markerEnd="url(#sim-arrow)"
                style={step === 1 ? { animation: "simflow 1s linear infinite" } : {}} opacity={step === 1 ? 1 : 0.25} />
            </g>

            {/* 連線：Orchestrator ↔ 模組 */}
            {SIM_MODULES.map((m) => {
              const active = activeModIds.includes(m.id);
              const vis = visited(m);
              return (<path key={"l" + m.id} d={`M ${OX} ${OY} L ${m.x} ${m.y}`} fill="none"
                stroke={active ? m.color : vis ? m.color : "#cbd5e1"}
                strokeWidth={active ? 2.6 : 1.5} strokeOpacity={active ? 1 : vis ? 0.45 : 0.3}
                strokeDasharray={active ? "6 8" : "0"} strokeLinecap="round"
                style={active ? { animation: "simflow 1s linear infinite" } : {}} />);
            })}

            {/* 模組 */}
            {SIM_MODULES.map((m) => {
              const active = activeModIds.includes(m.id);
              const vis = visited(m);
              const w = 124, h = 52, x = m.x - w / 2, y = m.y - h / 2;
              return (
                <g key={m.id} style={{ cursor: "pointer" }}
                  onMouseEnter={() => setTip(m.id)} onMouseLeave={() => setTip(null)} onClick={() => setTip((t) => (t === m.id ? null : m.id))}>
                  <rect x={x} y={y} width={w} height={h} rx={11} fill="#fff" filter={active ? "url(#simGlow)" : undefined} />
                  <rect x={x} y={y} width={w} height={h} rx={11} fill={m.color} fillOpacity={active ? 0.14 : vis ? 0.06 : 0.03}
                    stroke={m.color} strokeWidth={active ? 2.4 : vis ? 1.6 : 1.1} strokeOpacity={active ? 1 : vis ? 0.7 : 0.4} style={{ transition: "all .35s" }} />
                  <circle cx={x + 13} cy={y + 14} r={4} fill={active ? m.color : "#fff"} stroke={m.color} strokeWidth="1.5"
                    style={active ? { animation: "simpulse 1.2s ease-in-out infinite" } : {}} />
                  <text x={x + 23} y={y + 19} fontSize="12.5" fontWeight="700" fill={vis || active ? "#0b2545" : "#94a3b8"}>{m.zh}</text>
                  <text x={x + 11} y={y + 39} fontSize="9.5" fill={vis || active ? m.color : "#b4bfcc"} fontWeight="600">{m.name}</text>
                </g>);
            })}

            {/* 中央 Orchestrator */}
            <g filter="url(#simGlow)">
              <rect x={OX - 78} y={OY - 44} width={156} height={88} rx={15} fill="url(#orchGrad)" />
              <circle cx={OX} cy={OY - 18} r={4} fill="#7dd3fc" style={{ animation: "simpulse 1.4s ease-in-out infinite" }} />
              <text x={OX} y={OY + 2} textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff">AI Orchestrator</text>
              <text x={OX} y={OY + 22} textAnchor="middle" fontSize="10.5" fill="#9fc0e0">流程編排核心 ・ 條件收斂</text>
            </g>

            {/* 浮動標記 */}
            <FadeG show={flags.dataPack}>
              <rect x={300} y={168} width={120} height={24} rx={6} fill="#0891b2" />
              <text x={360} y={184} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">Context Pack Lite</text>
            </FadeG>
            <FadeG show={flags.draft}>
              <rect x={OX - 70} y={OY + 56} width={140} height={24} rx={6} fill="#fff" stroke="#7c3aed" strokeWidth="1.5" />
              <text x={OX} y={OY + 72} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#6d28d9">任務輸出草稿（初步）</text>
            </FadeG>
            <FadeG show={flags.review}>
              <rect x={409 - 50} y={384 + 34} width={100} height={22} rx={6} fill={flags.reviewDone ? "#059669" : "#ea580c"} style={{ transition: "fill .4s" }} />
              <text x={409} y={384 + 49} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">{flags.reviewDone ? "人工已確認 ✓" : "送人審…"}</text>
            </FadeG>
            <FadeG show={flags.cockpit}>
              <rect x={80 - 52} y={250 + 34} width={104} height={22} rx={6} fill="#7c3aed" />
              <text x={80} y={250 + 49} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">結構化任務結果</text>
            </FadeG>
            <FadeG show={flags.audit}>
              <rect x={151 - 52} y={384 + 34} width={104} height={22} rx={6} fill="#4f46e5" />
              <text x={151} y={384 + 49} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">軌跡已保存 ✓</text>
            </FadeG>

            {/* 模組 tooltip：對應技能節點 */}
            {tip && (() => {
              const m = SIM_MODULES.find((x) => x.id === tip);
              const below = m.y < OY; const th = 26 + m.nodes.length * 16;
              const ty = below ? m.y + 30 : m.y - 30 - th;
              const tx = Math.min(Math.max(m.x - 80, 4), 556 - 164);
              return (
                <foreignObject x={tx} y={ty} width={164} height={th + 4} style={{ pointerEvents: "none" }}>
                  <div style={{ background: "#0b2545", color: "#fff", borderRadius: 9, padding: "8px 10px", fontFamily: FONT, boxShadow: "0 6px 18px rgba(11,37,69,.3)" }}>
                    <div style={{ fontSize: 10, color: "#9fc0e0", fontWeight: 700, marginBottom: 5 }}>對應技能節點</div>
                    {m.nodes.map((nid) => (<div key={nid} style={{ fontSize: 10.5, lineHeight: 1.5, display: "flex", gap: 5 }}>
                      <b style={{ color: TRACKS[nid[0]] ? "#7dd3fc" : "#fff" }}>{nid}</b>
                      <span style={{ color: "#cdddef" }}>{NODE_MAP[nid] ? NODE_MAP[nid].title : ""}</span></div>))}
                  </div>
                </foreignObject>);
            })()}

            {/* Orchestrator 自身對應節點提示（hover 中央時用 tip='ORCH'）— 以小字標於核心下 */}
            <text x={OX} y={OY + 40} textAnchor="middle" fontSize="8.5" fill="#6f8fb3">對應 C3・D2・D5</text>
          </svg>
          <div style={{ textAlign: "center", fontSize: 11, color: "#94a3b8", marginTop: 2 }}>滑入或點擊任一模組，可查看對應的技能樹節點</div>
        </div>

        {/* 右：條件收斂面板 */}
        <div style={{ flex: "0 0 280px", minWidth: 250, padding: 16, borderLeft: "1px solid #eef2f6", background: "#fbfcfe" }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: "#94a3b8", letterSpacing: 0.5, marginBottom: 8 }}>完成條件收斂面板</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {CONDITIONS.map((c, i) => {
              const st = condState(c, step); const s = COND_STYLE[st];
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 9, padding: "9px 11px", borderRadius: 9, background: s.bg, border: "1px solid " + s.dot + "33", transition: "all .4s" }}>
                  <span style={{ width: 18, height: 18, borderRadius: "50%", flexShrink: 0, background: st === "done" ? s.dot : "transparent", border: st === "done" ? "none" : "2px solid " + s.dot, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 11, fontWeight: 700, transition: "all .4s",
                    animation: st === "inProgress" ? "simpulse 1.4s ease-in-out infinite" : "none" }}>{st === "done" ? "✓" : st === "needReview" ? "!" : i + 1}</span>
                  <span style={{ flex: 1, fontSize: 12, fontWeight: 600, color: s.fg }}>{c.label}</span>
                  <span style={{ fontSize: 9.5, fontWeight: 700, color: s.fg, opacity: 0.85 }}>{s.tag}</span>
                </div>); })}
          </div>
          <div style={{ marginTop: 14, padding: 11, borderRadius: 9, background: flags.done ? "#0b2545" : "#f1f5f9", transition: "all .5s", textAlign: "center" }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: flags.done ? "#fff" : "#94a3b8" }}>{flags.done ? "✓ 任務完成・條件收斂" : "條件逐步收斂中…"}</div>
          </div>
        </div>
      </div>

      {/* 旁白 + 輸出預覽 */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, padding: "10px 22px", borderTop: "1px solid #e2e8f0", background: "#f8fafc" }}>
        <div style={{ flex: "1 1 340px", minWidth: 280 }}>
          <div style={{ display: "inline-block", fontSize: 11, fontWeight: 700, color: "#fff", background: "#0b2545", padding: "3px 10px", borderRadius: 7, marginBottom: 8 }}>Step {step}／9</div>
          <div style={{ fontSize: 15.5, fontWeight: 700, color: "#0b2545", marginBottom: 6 }}>{cur.t}</div>
          <div style={{ fontSize: 13, color: "#334155", lineHeight: 1.7 }}>{cur.n}</div>
        </div>
        <div style={{ flex: "0 0 300px", minWidth: 260 }}><OutputPreview step={step} /></div>
      </div>

      {/* 關鍵訊息 */}
      <div style={{ padding: "16px 22px", background: "#0b2545", color: "#dce7f3", fontSize: 13, lineHeight: 1.8 }}>
        <span style={{ color: "#7dd3fc", fontWeight: 700 }}>關鍵訊息　</span>
        以 AI 為主的流程，不是全面自動化，而是由 AI 負責任務理解、上下文組裝、工具調用與條件追蹤；由人類負責例外確認、風險判斷與治理把關，最後形成可追蹤、可稽核、可複製的任務作業層。
      </div>
    </div>
  );
}
function FadeG({ show, children }) { return <g style={{ opacity: show ? 1 : 0, transition: "opacity .5s" }}>{children}</g>; }
function pill(bg, fg) { return { fontSize: 10, fontWeight: 600, padding: "2px 7px", borderRadius: 5, background: bg, color: fg }; }
function OutputPreview({ step }) {
  let title, items, color;
  if (step >= 9) { title = "Audit Trace 稽核軌跡"; color = "#4f46e5";
    items = ["使用的知識來源", "工具調用紀錄", "AI 判斷版本", "人工確認紀錄", "最終輸出版本"]; }
  else if (step >= 8) { title = "Task Cockpit 結構化結果"; color = "#7c3aed";
    items = ["建議使用表單", "補件說明草稿", "引用依據", "人工確認紀錄", "下一步建議"]; }
  else if (step >= 5) { title = "任務輸出草稿（初步）"; color = "#6d28d9";
    items = ["建議表單", "適用原因", "補件原因", "引用依據", "需人工確認事項"]; }
  else { title = "輸出預覽"; color = "#94a3b8"; items = null; }
  return (
    <div style={{ border: "1px solid " + color + "44", borderRadius: 11, background: "#fff", padding: 12, minHeight: 110 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color, marginBottom: 8 }}>{title}</div>
      {items ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {items.map((t, i) => (<div key={i} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11.5, color: "#334155" }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: color, flexShrink: 0 }} />{t}</div>))}
        </div>
      ) : (<div style={{ fontSize: 11.5, color: "#94a3b8", lineHeight: 1.6 }}>隨著流程推進，AI 會在此產生草稿、結構化結果與稽核軌跡。先從播放開始。</div>)}
    </div>
  );
}

/* ===================================================================
   分頁 0（主視覺）：未來流程模擬 — 左右對比
   =================================================================== */
const TRAD_NODES = [
  { id: 1, label: "接收需求", step: 1, pain: "任務理解依賴個人對來件的解讀，不同人可能有不同理解。" },
  { id: 2, label: "判斷任務類型", step: 2, pain: "是表單、補件還是 KYC 問題，主要靠經驗判斷。" },
  { id: 3, label: "查辦法與 SOP", step: 3, pain: "規定散落在多份辦法與 SOP，查找耗時且容易遺漏。" },
  { id: 4, label: "尋找表單／比對補件原因", step: 4, pain: "表單版本多，且需在腦中整合客戶情境與規則。" },
  { id: 5, label: "切換系統查資料", step: 5, pain: "在多個系統間切換查詢，操作繁瑣且容易出錯。" },
  { id: 6, label: "詢問主管或資深同仁", step: 6, pain: "例外與不確定多靠口頭詢問，過程難以留痕。" },
  { id: 7, label: "撰寫補件說明", step: 7, pain: "輸出品質受個人文字能力與經驗影響。" },
  { id: 8, label: "事後整理紀錄", step: 8, pain: "留痕多為事後補登，事後難以完整追溯。" },
];
const TRAD_FEATURES = ["任務理解依賴個人經驗", "查詢與判斷分散在不同文件與系統", "例外處理多依賴口頭詢問", "留痕多為事後整理", "新人學習成本高", "作業品質容易受人員經驗影響"];
const FW_INFO = {
  ORCH: { zh: "AI 任務協調中樞", en: "AI Orchestrator", fn: "在任務控制層之內協調任務理解、上下文組裝、知識與工具調用、條件追蹤與留痕。", nodes: ["C3", "D2", "D5"] },
  TS: { zh: "任務規格", en: "Task Spec", fn: "定義任務目的、必要輸入、輸出格式、可做與不可做事項。", nodes: ["C1", "C2", "C3", "C5"] },
  CE: { zh: "上下文組裝", en: "Context Engine", fn: "組裝任務情境、客戶條件、限制與輸出要求。", nodes: ["A3", "A4", "A5"] },
  KE: { zh: "知識工程", en: "Knowledge Engine", fn: "調用辦法、SOP、表單說明與 QA Pair。", nodes: ["A1", "A2", "A3"] },
  TR: { zh: "工具目錄", en: "Tool Registry", fn: "選擇可用的 CUA、RPA、API、Prompt 技能。", nodes: ["B2", "B3", "B4", "B5"] },
  HITL: { zh: "人審佇列", en: "HITL Queue", fn: "高風險、低信心、資料矛盾時交由人確認。", nodes: ["C5", "D4", "F2"] },
  AUDIT: { zh: "稽核軌跡", en: "Audit Trace", fn: "記錄知識引用、工具調用、AI 判斷與人工確認。", nodes: ["E3", "E5", "E6"] },
  COCKPIT: { zh: "任務駕駛艙", en: "Task Cockpit", fn: "呈現 AI 建議、引用依據、待確認事項與下一步建議。", nodes: ["F1", "F2", "F3", "F4"] },
};
const FOX = 240, FOY = 222;
const FW_MODULES = [
  { id: "TS", x: 240, y: 100, color: "#2563eb" },
  { id: "CE", x: 380, y: 150, color: "#0891b2" },
  { id: "KE", x: 100, y: 150, color: "#0ea5e9" },
  { id: "TR", x: 380, y: 252, color: "#0d9488" },
  { id: "HITL", x: 100, y: 252, color: "#7c3aed" },
  { id: "AUDIT", x: 165, y: 345, color: "#4f46e5" },
  { id: "COCKPIT", x: 315, y: 345, color: "#6366f1" },
];
// 每一步：out=AI 喚起的模組(扇出)、in=結果回流(扇入)、wait=等待中、loop=人審回流
const FW_STEPS = [
  { t: "任務進入", out: ["TS"], in: [], wait: [], loop: [], n: "同樣是企業開戶表單判斷與補件說明，傳統模式由人先理解需求；未來模式由 AI 先接收任務並讀取任務規格，確認要完成什麼、可以做什麼、不能做什麼。" },
  { t: "判斷任務與邊界", out: ["CE"], in: ["TS"], wait: [], loop: [], n: "AI 同時啟動任務規格與上下文組裝：一邊確認任務邊界（可做／不可做），一邊開始組裝任務情境——不是做完一步才換下一步。" },
  { t: "上下文與知識交錯", out: ["KE"], in: ["CE"], wait: [], loop: [], n: "上下文組裝與知識工程交錯並進：Context Engine 把客戶情境與限制整理回中樞，Knowledge Engine 同步調用辦法、表單規則與 QA Pair 並保留引用依據。" },
  { t: "多模組同時形成初判", out: ["TR"], in: ["KE"], wait: [], loop: [], n: "知識回流的同時，AI 視需要喚起工具目錄查資料，中樞據此形成初步任務判斷；多個模組同時活動，而非排隊。" },
  { t: "局部完成與結果回流", out: [], in: ["TR", "CE"], wait: ["HITL"], loop: [], n: "部分條件已完成、部分仍進行中：工具與上下文結果陸續回流中樞，而高風險事項已排入等待人審——流程是局部收斂，不是整排一起完成。" },
  { t: "例外與風險送人審", out: ["HITL"], in: [], wait: ["HITL"], loop: [], n: "遇到法人股東、授權人設定或規則不確定，AI 不硬判斷，而是把事項送入 HITL 人審佇列並等待——此時其他條件仍可繼續推進。" },
  { t: "人審回流與任務結果", out: ["COCKPIT"], in: ["COCKPIT"], wait: [], loop: ["HITL"], n: "人審結果回流到中樞（回圈），AI 據此續推任務；任務駕駛艙持續更新建議表單、補件草稿、引用依據、待確認事項與人審回覆。" },
  { t: "全程留痕與收斂", out: [], in: ["AUDIT", "COCKPIT"], wait: [], loop: [], n: "稽核軌跡在前面每一步就持續記錄，到此完成收斂：任務理解、知識調用、工具使用、人審確認與輸出全程留痕，形成可追蹤、可稽核、可複製的任務作業層。" },
];
// 持續接收的模組：AUDIT 自 step3、COCKPIT 自 step4 起持續記錄／更新
const FW_RECV = { AUDIT: 3, COCKPIT: 4 };
const ORCH_STEPS = [1, 2, 3, 4, 5, 6, 7, 8];
// 條件時間線 [step, state]，state ∈ notStarted/waiting/inProgress/needReview/done
const FW_COND = [
  { label: "任務意圖已辨識", by: "TS", tl: [[1, "inProgress"], [2, "done"]] },
  { label: "適用表單已判斷", by: "KE", tl: [[2, "waiting"], [3, "inProgress"], [6, "done"]] },
  { label: "相關規則已引用", by: "KE", tl: [[3, "inProgress"], [4, "done"]] },
  { label: "補件原因已整理", by: "CE", tl: [[3, "waiting"], [4, "inProgress"], [6, "done"]] },
  { label: "AI 行動邊界已檢查", by: "TS", tl: [[2, "inProgress"], [3, "done"]] },
  { label: "高風險事項已送人審", by: "HITL", tl: [[5, "waiting"], [6, "needReview"], [7, "done"]] },
  { label: "補件說明草稿已生成", by: "COCKPIT", tl: [[4, "waiting"], [6, "inProgress"], [7, "done"]] },
  { label: "稽核軌跡已保存", by: "AUDIT", tl: [[3, "inProgress"], [8, "done"]] },
];
const FW_CSTYLE = {
  notStarted: { bg: "#f8fafc", fg: "#94a3b8", dot: "#cbd5e1", tag: "未開始" },
  waiting: { bg: "#f1f5f9", fg: "#64748b", dot: "#94a3b8", tag: "等待中" },
  inProgress: { bg: "#eff6ff", fg: "#1d4ed8", dot: "#2563eb", tag: "進行中" },
  needReview: { bg: "#fff7ed", fg: "#c2410c", dot: "#ea580c", tag: "需人審" },
  done: { bg: "#ecfdf5", fg: "#047857", dot: "#059669", tag: "已完成" },
};
function fwCond(c, step) { let st = "notStarted"; for (const [s, v] of c.tl) if (step >= s) st = v; return st; }

// 技能節點 → 未來流程模組對應（p=主要高亮, s=次要高亮, all=整張亮起）
const FW_MAP = {
  A1: { p: ["KE"] }, A2: { p: ["KE"] }, A3: { p: ["KE", "CE"] }, A4: { p: ["CE", "KE"] },
  A5: { p: ["CE", "ORCH"] }, A6: { p: ["CE", "ORCH", "COCKPIT"] },
  B1: { p: ["TR"] }, B2: { p: ["TR"] }, B3: { p: ["TR", "AUDIT"] }, B4: { p: ["TR"] },
  B5: { p: ["TR", "AUDIT", "ORCH"] },
  C1: { p: ["TS"] }, C2: { p: ["TS", "KE", "TR"] }, C3: { p: ["TS", "ORCH"], s: ["CE", "KE", "TR"] },
  C4: { p: ["COCKPIT", "ORCH"] }, C5: { p: ["TS", "HITL", "AUDIT"] }, C6: { p: ["ORCH", "COCKPIT", "AUDIT"] },
  D1: { p: ["TS"] }, D2: { p: ["ORCH"] }, D3: { p: ["ORCH", "COCKPIT"] }, D4: { p: ["HITL", "ORCH"] },
  D5: { p: ["ORCH"], s: ["CE", "KE", "TR", "HITL", "AUDIT", "COCKPIT", "TS"] },
  E1: { p: ["KE", "AUDIT"] }, E2: { p: ["TS", "AUDIT"] }, E3: { p: ["AUDIT"] }, E4: { p: ["AUDIT"] },
  E5: { p: ["AUDIT", "HITL", "COCKPIT"] }, E6: { p: ["AUDIT", "COCKPIT", "ORCH"] },
  F1: { p: ["COCKPIT"] }, F2: { p: ["HITL", "COCKPIT"] }, F3: { p: ["COCKPIT"] }, F4: { p: ["COCKPIT", "AUDIT", "ORCH"] },
};
// 迷你版未來流程圖（沿用第一頁結構），依 map 高亮主要 / 次要模組
function MiniFuture({ map }) {
  const prim = new Set((map && map.p) || []);
  const sec = new Set((map && map.s) || []);
  const all = !!(map && map.all);
  const orchOn = all || prim.has("ORCH");
  const orchSec = !orchOn && sec.has("ORCH");
  return (
    <svg viewBox="0 0 480 400" preserveAspectRatio="xMidYMid meet" style={{ width: "100%", height: 232, display: "block" }}>
      <defs>
        <linearGradient id="mfOrch" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#134074" /><stop offset="100%" stopColor="#0b2545" /></linearGradient>
        <filter id="mfGlow" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#2563eb" floodOpacity="0.5" /></filter>
      </defs>
      <rect x={14} y={56} width={452} height={332} rx={18} fill="#7c3aed" fillOpacity={all ? 0.05 : 0.02} stroke="#7c3aed" strokeOpacity={all ? 0.85 : 0.35} strokeWidth={all ? 2.6 : 1.4} strokeDasharray="7 6" />
      <rect x={113} y={45} width={254} height={22} rx={11} fill="#fff" stroke="#e3d6fb" />
      <text x={240} y={60} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#6d28d9">Enterprise AI Harness ・ 企業 AI 任務控制層</text>
      {FW_MODULES.map((m) => {
        const isP = all || prim.has(m.id);
        const isS = !isP && (all ? false : sec.has(m.id));
        const c = isP || isS ? m.color : "#cbd5e1";
        const w = isP ? 2.6 : isS ? 1.7 : 1.1;
        const op = isP ? 1 : isS ? 0.5 : 0.28;
        return <line key={"ml" + m.id} x1={FOX} y1={FOY} x2={m.x} y2={m.y} stroke={c} strokeWidth={w} strokeOpacity={op} strokeDasharray={isP ? "6 8" : "0"} strokeLinecap="round" style={isP ? { animation: "mfflow 1.1s linear infinite" } : {}} />;
      })}
      {FW_MODULES.map((m) => {
        const inf = FW_INFO[m.id];
        const isPrimary = prim.has(m.id);
        const isSecondary = !isPrimary && (sec.has(m.id) || all);
        const tone = isPrimary ? 1 : isSecondary ? 2 : 3;
        const fo = [0, 0.16, 0.08, 0.03][tone];
        const sw = [0, 2.4, 1.6, 1.1][tone];
        const so = [0, 1, 0.7, 0.4][tone];
        const w = 116, h = 46, x = m.x - w / 2, y = m.y - h / 2;
        return (<g key={"mm" + m.id}>
          <rect x={x} y={y} width={w} height={h} rx={10} fill="#fff" filter={tone === 1 ? "url(#mfGlow)" : undefined} />
          <rect x={x} y={y} width={w} height={h} rx={10} fill={m.color} fillOpacity={fo} stroke={m.color} strokeWidth={sw} strokeOpacity={so} style={tone === 1 ? { animation: "mfpulse 1.4s ease-in-out infinite" } : {}} />
          <text x={x + 12} y={y + 17} fontSize="12" fontWeight="700" fill={tone <= 2 ? "#0b2545" : "#94a3b8"}>{inf.zh}</text>
          <text x={x + 12} y={y + 35} fontSize="9" fontWeight="600" fill={tone <= 2 ? m.color : "#b4bfcc"}>{inf.en}</text>
        </g>);
      })}
      <g>
        <rect x={FOX - 75} y={FOY - 35} width={150} height={70} rx={14} fill="url(#mfOrch)" filter={orchOn ? "url(#mfGlow)" : undefined} opacity={orchOn ? 1 : orchSec ? 0.92 : 0.78} />
        {orchOn && <circle cx={FOX} cy={FOY - 14} r={4} fill="#7dd3fc" style={{ animation: "mfpulse 1.3s ease-in-out infinite" }} />}
        <text x={FOX} y={FOY + 4} textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff">AI Orchestrator</text>
        <text x={FOX} y={FOY + 22} textAnchor="middle" fontSize="9.5" fill="#9fc0e0">AI 任務協調中樞</text>
      </g>
    </svg>
  );
}

function FutureWorkflowView() {
  const [step, setStep] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState("normal");
  const [mode, setMode] = useState("both");
  const [info, setInfo] = useState(null);
  const [hoverMod, setHoverMod] = useState(null);

  useEffect(() => {
    if (!playing) return;
    const ms = speed === "slow" ? 3200 : speed === "fast" ? 1100 : 2100;
    const id = setTimeout(() => { setStep((s) => { if (s >= 8) { setPlaying(false); return 8; } return s + 1; }); }, ms);
    return () => clearTimeout(id);
  }, [playing, step, speed]);

  const cur = FW_STEPS[step - 1];
  const isOut = (id) => cur.out.includes(id);
  const isIn = (id) => cur.in.includes(id);
  const isWait = (id) => cur.wait.includes(id);
  const isLoop = (id) => cur.loop.includes(id);
  const isRecv = (id) => FW_RECV[id] != null && step >= FW_RECV[id];
  const everActive = (id) => isRecv(id) || FW_STEPS.some((st, i) => i + 1 <= step && (st.out.includes(id) || st.in.includes(id) || st.wait.includes(id) || st.loop.includes(id)));
  const modActive = (id) => isOut(id) || isIn(id) || isWait(id) || isLoop(id);

  const btn = (on) => ({ fontSize: 12.5, fontWeight: 600, padding: "7px 12px", borderRadius: 8, cursor: "pointer", border: "1px solid " + (on ? "#0b2545" : "#cbd5e1"), background: on ? "#0b2545" : "#fff", color: on ? "#fff" : "#334155", transition: "all .15s" });
  const seg = (on) => ({ fontSize: 11.5, fontWeight: on ? 700 : 500, padding: "5px 11px", borderRadius: 7, cursor: "pointer", border: "1px solid " + (on ? "#0b2545" : "#cbd5e1"), background: on ? "#0b2545" : "#fff", color: on ? "#fff" : "#475569" });
  const showLeft = mode !== "ai";
  const showRight = mode !== "trad";

  return (
    <div>
      <style>{`@keyframes fwflow{to{stroke-dashoffset:-28}}@keyframes fwpulse{0%,100%{opacity:.35}50%{opacity:1}}`}</style>

      {/* 標題 */}
      <div style={{ padding: "16px 22px 10px", borderBottom: "1px solid #e2e8f0" }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: "#0b2545" }}>未來流程模擬：從人推流程到 AI 協調任務</div>
        <div style={{ fontSize: 13, color: "#475569", marginTop: 3 }}>以企業開戶「表單判斷與補件說明」為例。未來流程不是線性，而是 AI 中樞同時調動多模組、條件交錯收斂、人審回流、全程留痕。</div>
      </div>

      {/* 控制列 */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: "12px 22px", background: "#f8fafc", borderBottom: "1px solid #eef2f6" }}>
        <button style={btn(playing)} onClick={() => { if (step >= 8) setStep(1); setPlaying((p) => !p); }}>{playing ? "❙❙ 暫停" : "▶ 播放"}</button>
        <button style={btn(false)} onClick={() => { setPlaying(false); setStep((s) => Math.max(1, s - 1)); }}>‹ 上一步</button>
        <button style={btn(false)} onClick={() => { setPlaying(false); setStep((s) => Math.min(8, s + 1)); }}>下一步 ›</button>
        <button style={btn(false)} onClick={() => { setStep(1); setPlaying(true); }}>↺ 重播</button>
        <div style={{ display: "flex", alignItems: "center", gap: 4, marginLeft: 4 }}>
          <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>速度</span>
          {[["slow", "慢"], ["normal", "正常"], ["fast", "快"]].map(([k, t]) => <button key={k} style={seg(speed === k)} onClick={() => setSpeed(k)}>{t}</button>)}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4, marginLeft: 4 }}>
          <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>顯示</span>
          {[["both", "同步對比"], ["trad", "只看傳統"], ["ai", "只看 AI"]].map(([k, t]) => <button key={k} style={seg(mode === k)} onClick={() => setMode(k)}>{t}</button>)}
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12, color: "#64748b" }}>步驟 <b style={{ color: "#0b2545" }}>{step}</b> / 8</span>
          <div style={{ width: 120, height: 6, background: "#e2e8f0", borderRadius: 3, overflow: "hidden" }}><div style={{ width: (step / 8 * 100) + "%", height: "100%", background: "#0b2545", transition: "width .4s" }} /></div>
        </div>
      </div>

      {/* 案例條 */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", padding: "9px 22px", background: "#fbfcfe", borderBottom: "1px solid #eef2f6", fontSize: 12 }}>
        <span style={{ fontWeight: 700, color: "#0b2545" }}>案例 · 企業開戶表單判斷與補件說明</span>
        {[["客戶類型", "公司戶"], ["申請事項", "新戶開戶 + 網銀服務"], ["風險提示", "涉及法人股東與授權人設定"]].map(([k, v]) => (
          <span key={k} style={{ color: "#475569" }}><span style={{ color: "#94a3b8" }}>{k}：</span>{v}</span>))}
      </div>

      {/* 左右對比 — 約 1:3 */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "stretch" }}>
        {/* 左：傳統（對照參考，約 1/4） */}
        {showLeft && (
          <div style={{ flex: showRight ? "1 1 0%" : "1 1 100%", minWidth: 190, padding: "14px 14px", borderRight: showRight ? "1px solid #eef2f6" : "none", background: "#fcfcfd" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#94a3b8" }} />
              <span style={{ fontSize: 12.5, fontWeight: 700, color: "#64748b" }}>傳統 Human-centric</span>
            </div>
            <div style={{ fontSize: 10, color: "#b4bfcc", marginBottom: 10, paddingLeft: 14 }}>對照參考 · 線性、依賴個人</div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              {TRAD_NODES.map((n, i) => {
                const active = n.step === step; const done = n.step < step;
                return (<React.Fragment key={n.id}>
                  <button onClick={() => setInfo({ type: "trad", id: n.id })} style={{ textAlign: "left", display: "flex", alignItems: "center", gap: 7, padding: "5px 8px", borderRadius: 7, cursor: "pointer", transition: "all .3s",
                    background: active ? "#475569" : done ? "#f1f5f9" : "#fff", border: "1px solid " + (active ? "#475569" : "#e7ebf0"), opacity: n.step > step ? 0.5 : 1 }}>
                    <span style={{ width: 15, height: 15, flexShrink: 0, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700,
                      background: active ? "#fff" : done ? "#94a3b8" : "transparent", color: active ? "#475569" : "#fff", border: active || done ? "none" : "1.5px solid #cbd5e1" }}>{done ? "✓" : n.id}</span>
                    <span style={{ fontSize: 11, fontWeight: active ? 700 : 500, color: active ? "#fff" : done ? "#64748b" : "#94a3b8", lineHeight: 1.25 }}>{n.label}</span>
                  </button>
                  {i < TRAD_NODES.length - 1 && <div style={{ height: 5, display: "flex", justifyContent: "center" }}><div style={{ width: 2, background: "#dbe2ea" }} /></div>}
                </React.Fragment>);
              })}
            </div>
            <div style={{ marginTop: 12, padding: 9, borderRadius: 8, background: "#f8fafc", border: "1px solid #eef2f6" }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", marginBottom: 5 }}>傳統流程特徵</div>
              {["依賴個人經驗", "查找分散在多文件／系統", "例外靠口頭詢問", "留痕多為事後整理"].map((f, i) => <div key={i} style={{ fontSize: 10.5, color: "#64748b", lineHeight: 1.6 }}>· {f}</div>)}
            </div>
          </div>
        )}

        {/* 右：AI（主畫面，約 3/4） */}
        {showRight && (
          <div style={{ flex: showLeft ? "3 1 0%" : "1 1 100%", minWidth: 300, padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#2563eb" }} />
              <span style={{ fontSize: 15, fontWeight: 700, color: "#0b2545" }}>未來 AI-Orchestrated Workflow</span>
              <span style={{ fontSize: 11, color: "#7c3aed", fontWeight: 600, marginLeft: 4 }}>任務中心 · 交錯並進 · 條件收斂 · 人審回流</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "flex-start" }}>
              {/* 任務網路圖 */}
              <div style={{ flex: "1 1 420px", minWidth: 270 }}>
                <svg viewBox="0 0 480 400" preserveAspectRatio="xMidYMid meet" style={{ width: "100%", height: 392, display: "block" }}>
                  <defs>
                    <linearGradient id="fwOrch" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#134074" /><stop offset="100%" stopColor="#0b2545" /></linearGradient>
                    <filter id="fwGlow" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#2563eb" floodOpacity="0.4" /></filter>
                    <marker id="fw-out" markerWidth="8" markerHeight="8" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L6,3.5 L0,7 Z" fill="#475569" /></marker>
                    <marker id="fw-in" markerWidth="8" markerHeight="8" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L6,3.5 L0,7 Z" fill="#059669" /></marker>
                    <marker id="fw-loop" markerWidth="9" markerHeight="9" refX="7" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L7,3.5 L0,7 Z" fill="#7c3aed" /></marker>
                  </defs>

                  {/* Enterprise AI Harness 外框 */}
                  <rect x={14} y={56} width={452} height={332} rx={18} fill="#7c3aed" fillOpacity={0.022} stroke="#7c3aed" strokeOpacity={0.42} strokeWidth={1.5} strokeDasharray="7 6" />
                  <rect x={113} y={45} width={254} height={22} rx={11} fill="#fff" stroke="#e3d6fb" />
                  <text x={240} y={60} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#6d28d9">Enterprise AI Harness ・ 企業 AI 任務控制層</text>

                  {/* 連線（扇出 / 扇入 / 等待 / 回流 / 持續接收） */}
                  {FW_MODULES.map((m) => {
                    const out = isOut(m.id), inn = isIn(m.id), wait = isWait(m.id), loop = isLoop(m.id), recv = isRecv(m.id), ever = everActive(m.id);
                    const segs = [];
                    if (loop) segs.push({ d: "in", c: "#7c3aed", w: 3, anim: true, mk: "url(#fw-loop)", label: "回流" });
                    if (inn && !loop) segs.push({ d: "in", c: "#059669", w: 2.4, anim: true, mk: "url(#fw-in)" });
                    if (out) segs.push({ d: "out", c: m.color, w: 2.6, anim: true, mk: "url(#fw-out)" });
                    if (wait && !out && !inn && !loop) segs.push({ d: "out", c: "#ea580c", w: 2, anim: true, mk: "url(#fw-out)" });
                    if (segs.length === 0) {
                      if (recv) segs.push({ d: "in", c: m.color, w: 1.5, anim: true, op: 0.5 });
                      else if (ever) segs.push({ d: "out", c: m.color, w: 1.4, anim: false, op: 0.45 });
                      else segs.push({ d: "out", c: "#cbd5e1", w: 1.2, anim: false, op: 0.3 });
                    }
                    return segs.map((sg, k) => {
                      const x1 = sg.d === "out" ? FOX : m.x, y1 = sg.d === "out" ? FOY : m.y;
                      const x2 = sg.d === "out" ? m.x : FOX, y2 = sg.d === "out" ? m.y : FOY;
                      const mx = (m.x + FOX) / 2, my = (m.y + FOY) / 2;
                      return (<g key={m.id + k}>
                        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={sg.c} strokeWidth={sg.w} strokeOpacity={sg.op != null ? sg.op : 1}
                          strokeDasharray={sg.anim ? "6 8" : "0"} markerEnd={sg.mk} strokeLinecap="round"
                          style={sg.anim ? { animation: "fwflow 1s linear infinite" } : {}} />
                        {sg.label && (<g><rect x={mx - 17} y={my - 9} width={34} height={15} rx={7} fill="#fff" stroke="#7c3aed" strokeOpacity={0.5} />
                          <text x={mx} y={my + 2} textAnchor="middle" fontSize="9" fontWeight="700" fill="#7c3aed">{sg.label}</text></g>)}
                      </g>);
                    });
                  })}

                  {/* 模組 */}
                  {FW_MODULES.map((m) => {
                    const inf = FW_INFO[m.id];
                    const active = modActive(m.id) || hoverMod === m.id;
                    const recv = isRecv(m.id) && !active;
                    const ever = everActive(m.id);
                    const tone = active ? 1 : recv ? 2 : ever ? 3 : 4;
                    const fo = [0, 0.15, 0.09, 0.06, 0.03][tone];
                    const sw = [0, 2.3, 1.7, 1.5, 1.1][tone];
                    const so = [0, 1, 0.85, 0.7, 0.4][tone];
                    const w = 116, h = 46, x = m.x - w / 2, y = m.y - h / 2;
                    return (<g key={m.id} style={{ cursor: "pointer" }}
                      onMouseEnter={() => setHoverMod(m.id)} onMouseLeave={() => setHoverMod(null)} onClick={() => setInfo({ type: "mod", id: m.id })}>
                      <rect x={x} y={y} width={w} height={h} rx={10} fill="#fff" filter={active ? "url(#fwGlow)" : undefined} />
                      <rect x={x} y={y} width={w} height={h} rx={10} fill={m.color} fillOpacity={fo} stroke={m.color} strokeWidth={sw} strokeOpacity={so} style={{ transition: "all .3s" }} />
                      <circle cx={x + 12} cy={y + 13} r={3.5} fill={active || recv ? m.color : "#fff"} stroke={m.color} strokeWidth="1.4" style={active || recv ? { animation: "fwpulse 1.2s ease-in-out infinite" } : {}} />
                      <text x={x + 21} y={y + 17} fontSize="12" fontWeight="700" fill={tone <= 3 ? "#0b2545" : "#94a3b8"}>{inf.zh}</text>
                      <text x={x + 10} y={y + 35} fontSize="9" fontWeight="600" fill={tone <= 3 ? m.color : "#b4bfcc"}>{inf.en}</text>
                      {isWait(m.id) && (<g><rect x={x + w - 38} y={y - 8} width={42} height={15} rx={7} fill="#fff7ed" stroke="#fed7aa" /><text x={x + w - 17} y={y + 3} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#c2410c">等待中</text></g>)}
                      {recv && (<g><rect x={x + w - 40} y={y - 8} width={44} height={15} rx={7} fill="#eef2ff" stroke="#c7d2fe" /><text x={x + w - 18} y={y + 3} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#4338ca">持續記錄</text></g>)}
                    </g>);
                  })}

                  {/* AI Orchestrator 中央 */}
                  <g style={{ cursor: "pointer" }} onClick={() => setInfo({ type: "mod", id: "ORCH" })}>
                    <rect x={FOX - 75} y={FOY - 35} width={150} height={70} rx={14} fill="url(#fwOrch)" filter="url(#fwGlow)" />
                    <circle cx={FOX} cy={FOY - 14} r={3.5} fill="#7dd3fc" style={{ animation: "fwpulse 1.3s ease-in-out infinite" }} />
                    <text x={FOX} y={FOY + 4} textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff">AI Orchestrator</text>
                    <text x={FOX} y={FOY + 22} textAnchor="middle" fontSize="9.5" fill="#9fc0e0">AI 任務協調中樞</text>
                  </g>
                </svg>
                <div style={{ textAlign: "center", fontSize: 10.5, color: "#94a3b8", marginTop: 1 }}>綠色＝結果回流中樞 · 紫色＝人審回流 · 橘色＝等待人審 · 點模組看技能節點</div>
              </div>

              {/* 條件收斂面板（混合狀態） */}
              <div style={{ flex: "1 1 230px", minWidth: 220 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", marginBottom: 6 }}>完成條件收斂面板 · 局部收斂</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  {FW_COND.map((c, i) => {
                    const st = fwCond(c, step); const cs = FW_CSTYLE[st];
                    const dashed = st === "waiting";
                    return (<button key={i} onClick={() => setInfo({ type: "cond", id: i })} style={{ textAlign: "left", display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", borderRadius: 8, background: cs.bg, border: "1px solid " + cs.dot + "44", cursor: "pointer", transition: "all .4s" }}>
                      <span style={{ width: 16, height: 16, flexShrink: 0, borderRadius: "50%", background: st === "done" ? cs.dot : "transparent", border: st === "done" ? "none" : "2px " + (dashed ? "dashed" : "solid") + " " + cs.dot, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10, fontWeight: 700, animation: st === "inProgress" ? "fwpulse 1.4s ease-in-out infinite" : "none" }}>{st === "done" ? "✓" : st === "needReview" ? "!" : ""}</span>
                      <span style={{ flex: 1, fontSize: 11.5, fontWeight: 600, color: cs.fg, lineHeight: 1.2 }}>{c.label}</span>
                      <span style={{ fontSize: 9.5, fontWeight: 700, color: cs.fg, opacity: 0.85 }}>{cs.tag}</span>
                    </button>);
                  })}
                </div>
                <div style={{ marginTop: 8, fontSize: 10.5, color: "#94a3b8", lineHeight: 1.6 }}>條件不是整排往前走，而是已完成、進行中、等待、需人審交錯並進。</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 旁白 + 互動資訊 */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, padding: "12px 22px", borderTop: "1px solid #e2e8f0", background: "#f8fafc" }}>
        <div style={{ flex: "1 1 360px", minWidth: 280 }}>
          <div style={{ display: "inline-block", fontSize: 11, fontWeight: 700, color: "#fff", background: "#0b2545", padding: "3px 10px", borderRadius: 7, marginBottom: 7 }}>Step {step}／8 ・ {cur.t}</div>
          <div style={{ fontSize: 13, color: "#334155", lineHeight: 1.75 }}>{cur.n}</div>
        </div>
        <div style={{ flex: "1 1 240px", minWidth: 240 }}><FwInfoCard info={info} onClear={() => setInfo(null)} /></div>
      </div>

      {/* 差異總結 */}
      <div style={{ padding: "16px 22px", borderTop: "1px solid #e2e8f0" }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#0b2545", marginBottom: 10 }}>差異總結</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <SummaryCard color="#64748b" tag="傳統模式" title="人推流程" items={["人負責理解、查詢、判斷、追蹤與留痕", "流程品質受經驗差異影響", "例外與知識多散在個人經驗中"]} />
          <SummaryCard color="#2563eb" tag="AI-Orchestrated 模式" title="AI 協調任務" items={["AI 同時調動任務規格、上下文、知識與工具", "人負責風險確認、例外判斷與治理把關", "以條件收斂、人審回流方式推進"]} />
          <SummaryCard color="#7c3aed" tag="關鍵前提" title="必須有 AI 任務控制層" sub="Enterprise AI Harness" items={["任務規格", "上下文政策", "工具權限", "人審機制", "稽核留痕"]} />
        </div>
      </div>

      {/* 關鍵訊息 */}
      <div style={{ padding: "16px 22px", background: "#0b2545", color: "#dce7f3", fontSize: 13, lineHeight: 1.85 }}>
        <span style={{ color: "#7dd3fc", fontWeight: 700 }}>最終目標　</span>
        不是把人類流程改成 AI 版的一條新線，也不是全面自動化；而是 AI 作為任務協調中樞，在 Enterprise AI Harness 內同時調動任務規格、上下文、知識、工具、人審與稽核機制，以條件收斂方式推進任務；人類負責例外確認、風險判斷與治理把關，最後形成可追蹤、可稽核、可複製的任務作業層。
      </div>
    </div>
  );
}
function FwInfoCard({ info, onClear }) {
  const head = (title, sub, color) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 7 }}>
      <div><div style={{ fontSize: 13.5, fontWeight: 700, color: color || "#0b2545" }}>{title}</div>{sub && <div style={{ fontSize: 10.5, color: "#94a3b8" }}>{sub}</div>}</div>
      <button onClick={onClear} style={{ fontSize: 10.5, color: "#94a3b8", border: "none", background: "transparent", cursor: "pointer" }}>清除</button>
    </div>);
  const chip = (k, t) => (<span key={k} style={{ display: "inline-block", fontSize: 10.5, fontWeight: 600, padding: "2px 7px", borderRadius: 6, background: "#eef2f8", color: "#0b2545", marginRight: 5, marginBottom: 4 }}>{k}{t ? "・" + t : ""}</span>);
  const box = (children) => (<div style={{ border: "1px solid #e2e8f0", borderRadius: 11, background: "#fff", padding: 12, minHeight: 96 }}>{children}</div>);

  if (!info) return box(<div style={{ fontSize: 11.5, color: "#94a3b8", lineHeight: 1.7 }}>點擊左側傳統流程節點、右側 AI 模組或任一完成條件，這裡會顯示對應說明與技能樹節點。</div>);
  if (info.type === "trad") {
    const n = TRAD_NODES.find((x) => x.id === info.id);
    return box(<>{head(n.label, "傳統流程節點", "#475569")}<div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", marginBottom: 3 }}>痛點</div><div style={{ fontSize: 12, color: "#334155", lineHeight: 1.6 }}>{n.pain}</div></>);
  }
  if (info.type === "mod") {
    const m = FW_INFO[info.id];
    return box(<>{head(m.zh, m.en, "#0b2545")}<div style={{ fontSize: 12, color: "#334155", lineHeight: 1.6, marginBottom: 8 }}>{m.fn}</div>
      <div style={{ fontSize: 10.5, fontWeight: 700, color: "#94a3b8", marginBottom: 4 }}>對應技能樹節點</div>
      <div>{m.nodes.map((nid) => chip(nid, NODE_MAP[nid] ? NODE_MAP[nid].title : ""))}</div></>);
  }
  const c = FW_COND[info.id]; const by = FW_INFO[c.by];
  return box(<>{head(c.label, "完成條件", "#0b2545")}
    <div style={{ fontSize: 12, color: "#334155", lineHeight: 1.6 }}>此條件主要由 <b style={{ color: "#2563eb" }}>{by.zh}（{by.en}）</b> 在流程中完成。</div>
    <div style={{ marginTop: 8 }}>{by.nodes.map((nid) => chip(nid, NODE_MAP[nid] ? NODE_MAP[nid].title : ""))}</div></>);
}
function SummaryCard({ color, tag, title, sub, items }) {
  return (
    <div style={{ flex: "1 1 240px", minWidth: 220, border: "1px solid #e2e8f0", borderTop: "3px solid " + color, borderRadius: 11, background: "#fff", padding: 14 }}>
      <div style={{ fontSize: 10.5, fontWeight: 700, color, letterSpacing: 0.4, marginBottom: 3 }}>{tag}</div>
      <div style={{ fontSize: 15, fontWeight: 700, color: "#0b2545" }}>{title}</div>
      {sub && <div style={{ fontSize: 10.5, color: "#94a3b8", marginBottom: 6 }}>{sub}</div>}
      <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 5 }}>
        {items.map((t, i) => <div key={i} style={{ fontSize: 12, color: "#334155", lineHeight: 1.5, display: "flex", gap: 7 }}><span style={{ color, fontWeight: 700 }}>·</span>{t}</div>)}
      </div>
    </div>);
}

/* ===================================================================
   外層：分頁切換
   =================================================================== */
export default function App() {
  const [tab, setTab] = useState("future");
  const Tab = ({ id, label, sub }) => {
    const on = tab === id;
    return (
      <button onClick={() => setTab(id)} style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 1,
        padding: "10px 18px", border: "none", borderBottom: "3px solid " + (on ? "#0b2545" : "transparent"),
        background: "transparent", cursor: "pointer", transition: "all .15s" }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: on ? "#0b2545" : "#94a3b8" }}>{label}</span>
        <span style={{ fontSize: 10.5, color: on ? "#64748b" : "#b4bfcc" }}>{sub}</span>
      </button>);
  };
  return (
    <div style={{ fontFamily: FONT, background: "#fff", color: "#0f172a", width: "100%", minHeight: 640 }}>
      <div style={{ padding: "12px 22px 0", borderBottom: "1px solid #e2e8f0" }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#3b6ea5", letterSpacing: 0.5, marginBottom: 6 }}>AI-ORCHESTRATED WORKFLOW</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <Tab id="future" label="未來流程模擬" sub="從 Human-centric 到 AI-Orchestrated" />
          <Tab id="tree" label="技能樹總覽" sub="六線能力地圖 → 流程未來" />
        </div>
      </div>
      {tab === "future" ? <FutureWorkflowView /> : <SkillTreeView />}
    </div>
  );
}
