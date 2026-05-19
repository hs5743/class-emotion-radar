import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  increment,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = window.CLASS_EMOTION_RADAR_FIREBASE_CONFIG || {};
const adminEmails = window.CLASS_EMOTION_RADAR_ADMIN_EMAILS || [];
const firebaseReady = Boolean(firebaseConfig.projectId && !String(firebaseConfig.projectId).startsWith("PASTE_"));

const supportCards = [
  { id: "heard", text: "我聽見你了" },
  { id: "together", text: "你不是一個人" },
  { id: "breathe", text: "先慢慢呼吸" },
  { id: "cheer", text: "我為你加油" },
  { id: "rest", text: "可以先休息一下" },
  { id: "thanks", text: "謝謝你說出來" }
];

const quadrantMeta = {
  yellow: { label: "黃區 舒適 × 高能量", color: "#b98300" },
  green: { label: "綠區 舒適 × 低能量", color: "#487d42" },
  blue: { label: "藍區 不舒服 × 低能量", color: "#397889" },
  red: { label: "紅區 不舒服 × 高能量", color: "#af4946" },
  unknown: { label: "問號雲 還說不出來", color: "#77756d" }
};

const weatherCards = [
  {
    id: "sun",
    title: "太陽",
    caption: "開心有精神",
    quadrant: "yellow",
    x: 82,
    y: 82,
    words: ["開心", "有精神", "興奮", "想玩", "期待"]
  },
  {
    id: "rainbow",
    title: "彩虹",
    caption: "期待亮亮的",
    quadrant: "yellow",
    x: 68,
    y: 78,
    words: ["期待", "驚喜", "得意", "充滿希望", "很想試試看"]
  },
  {
    id: "breeze",
    title: "微風",
    caption: "平靜舒服",
    quadrant: "green",
    x: 74,
    y: 32,
    words: ["平靜", "舒服", "安心", "放鬆", "還不錯"]
  },
  {
    id: "rain",
    title: "小雨",
    caption: "難過累累的",
    quadrant: "blue",
    x: 28,
    y: 26,
    words: ["難過", "累累的", "失望", "想休息", "想安靜"]
  },
  {
    id: "cloud",
    title: "烏雲",
    caption: "悶悶不想說",
    quadrant: "blue",
    x: 25,
    y: 38,
    words: ["悶悶的", "孤單", "不想說", "沒力", "被忽略"]
  },
  {
    id: "thunder",
    title: "打雷",
    caption: "生氣緊張",
    quadrant: "red",
    x: 24,
    y: 82,
    words: ["生氣", "緊張", "害怕", "煩", "快忍不住"]
  },
  {
    id: "question",
    title: "問號雲",
    caption: "我還說不出來",
    quadrant: "unknown",
    x: 50,
    y: 50,
    words: ["不知道", "說不出來", "怪怪的", "想一下", "需要老師陪我想"]
  }
];

const simpleWords = {
  yellow: {
    lower: ["開心", "興奮", "期待", "有活力", "快樂", "好玩", "想參加", "很棒"],
    middle: ["開心", "興奮", "期待", "有活力", "自信", "雀躍", "受到鼓舞", "充滿幹勁", "樂觀", "驕傲"],
    upper: ["雀躍", "自信", "受到肯定", "充滿希望", "迫不及待", "受到鼓舞", "成就感", "熱情", "興奮", "樂觀"]
  },
  green: {
    lower: ["平靜", "放鬆", "安心", "舒服", "滿足", "安全", "溫暖", "休息好了"],
    middle: ["平靜", "放鬆", "安心", "舒服", "滿足", "穩定", "被支持", "自在", "知足", "沉著"],
    upper: ["安定", "釋然", "有安全感", "心裡踏實", "沉著", "自在", "滿足", "平衡", "柔和", "寧靜"]
  },
  blue: {
    lower: ["難過", "累", "孤單", "失望", "不想說話", "無力", "害羞", "想休息"],
    middle: ["難過", "失落", "疲憊", "孤單", "委屈", "沮喪", "無力", "被忽略", "灰心", "受傷"],
    upper: ["失落", "疲憊", "被忽略", "委屈", "受傷", "沮喪", "無力", "空空的", "孤立", "灰心"]
  },
  red: {
    lower: ["生氣", "緊張", "害怕", "煩", "急", "想哭", "嚇到", "壓力大"],
    middle: ["生氣", "緊張", "焦慮", "煩躁", "壓力大", "驚慌", "不安", "委屈", "害怕", "快忍不住"],
    upper: ["焦慮", "煩躁", "緊繃", "憤怒", "驚慌", "防衛", "不知所措", "被威脅", "壓迫", "快失控"]
  }
};

const fullGrid = [
  ["火大", "驚慌", "壓力重", "坐立難安", "震驚", "驚喜", "振奮", "歡慶", "心花開", "欣喜"],
  ["憤怒", "氣沖沖", "挫折", "緊繃", "錯愕", "活躍", "愉悅", "有動力", "受啟發", "興高采烈"],
  ["生氣", "擔心", "著急", "緊張", "不安", "精神充足", "生氣勃勃", "興奮", "樂觀", "熱情"],
  ["焦慮", "憂心", "在意", "被惹惱", "被打擾", "開心", "專注", "快樂", "驕傲", "激動"],
  ["反感", "困擾", "關心", "忐忑", "不太高興", "愉快", "欣喜", "有希望", "好玩", "幸福"],
  ["厭煩", "沉悶", "失望", "低落", "提不起勁", "自在", "隨和", "知足", "有愛", "滿意"],
  ["悲觀", "悶悶的", "洩氣", "難過", "無聊", "平靜", "安全", "滿意", "感謝", "感動"],
  ["疏離", "悲傷", "孤單", "心碎", "疲累", "放鬆", "冷靜", "安穩", "有福氣", "平衡"],
  ["沮喪", "抑鬱", "不想理人", "精疲力盡", "疲乏", "柔和", "沉思", "和平", "舒適", "無憂"],
  ["絕望", "無望", "孤寂", "耗盡", "枯竭", "想睡", "安於現況", "平寧", "安適", "安詳"]
];

const state = {
  app: null,
  db: null,
  auth: null,
  user: null,
  unsubWall: null,
  unsubSession: null,
  applyingSessionUpdate: false,
  classId: "main",
  sessionId: todayKey(),
  session: {
    className: "示範班級",
    classSize: 30,
    vocabMode: "simple",
    gradeBand: "lower",
    lowerDisplayMode: "weather",
    open: true
  },
  selectedSeat: null,
  selected: null,
  selectedWeatherId: null,
  selectedWords: [],
  publicEntries: [],
  teacherRows: [],
  history: []
};

if (firebaseReady) {
  state.app = initializeApp(firebaseConfig);
  state.db = getFirestore(state.app);
  state.auth = getAuth(state.app);
  onAuthStateChanged(state.auth, user => {
    state.user = user;
    updateAuthUi();
    if (user) {
      subscribeCurrentSession();
      if (isConfiguredTeacher()) loadTeacherData({ silent: true });
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  bindUi();
  renderWeatherCards();
  renderSupportCards();
  renderVocabGrid();
  setDefaultInputs();
  bindModalUi();
  if (!firebaseReady) loadDemoData();
  renderTodayDisplay();
  renderSeatGrid();
  renderRecommendedWords();
  updateWall();
  subscribeCurrentSession();
  subscribeWall(false);
  loadEmotionHistory();
  setupDateWatcher();
  updateAuthUi();
  if (!firebaseReady) {
    setSessionSaveStatus("示範模式：資料只存在這台瀏覽器，不會跨瀏覽器同步。", "dirty");
    toast("目前使用示範模式。填入 firebase-config.js 後即可連接資料庫。");
  }
});

function bindUi() {
  document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => showView(tab.dataset.view));
  });
  $("#moodMeter").addEventListener("click", handleMeterClick);
  $("#teacherGradeBand").addEventListener("change", updateStudentInputMode);
  $("#teacherLowerDisplayMode").addEventListener("change", updateStudentInputMode);
  ["#teacherClassName", "#teacherClassSize", "#teacherVocabMode", "#teacherGradeBand", "#teacherLowerDisplayMode"].forEach(selector => {
    const el = $(selector);
    el.addEventListener("input", markSessionDirty);
    el.addEventListener("change", markSessionDirty);
  });
  $("#submitBtn").addEventListener("click", submitCheckin);
  $("#refreshWallBtn").addEventListener("click", () => subscribeWall(true));
  $("#teacherLoginBtn").addEventListener("click", teacherLogin);
  $("#teacherLogoutBtn").addEventListener("click", teacherLogout);
  $("#saveSessionBtn").addEventListener("click", saveTeacherSession);
  $("#loadTeacherDataBtn").addEventListener("click", loadTeacherData);
  $("#clearTodayBtn").addEventListener("click", clearTodayData);
  $("#exportCsvBtn").addEventListener("click", exportCsv);
}

function bindModalUi() {
  $("#closeStudentModal").addEventListener("click", closeStudentModal);
  $("#studentModal").addEventListener("click", event => {
    if (event.target.id === "studentModal") closeStudentModal();
  });
}

function setDefaultInputs() {
  $("#teacherClassId").value = "main";
  $("#teacherSessionId").value = todayKey();
  $("#teacherClassName").value = "示範班級";
}

function renderTodayDisplay() {
  const text = formatDisplayDate(new Date());
  const dateBox = $("#todayDisplay");
  if (dateBox) dateBox.textContent = `今天：${text}`;
}

function setupDateWatcher() {
  setInterval(ensureCurrentDate, 60 * 1000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) ensureCurrentDate();
  });
  window.addEventListener("focus", ensureCurrentDate);
}

function ensureCurrentDate() {
  const currentKey = todayKey();
  renderTodayDisplay();
  if (state.sessionId === currentKey) return;
  state.sessionId = currentKey;
  $("#teacherSessionId").value = currentKey;
  state.selectedSeat = null;
  state.selected = null;
  state.selectedWeatherId = null;
  state.selectedWords = [];
  state.publicEntries = [];
  state.teacherRows = [];
  renderSelectedPoint();
  renderRecommendedWords();
  renderTeacherRows();
  updateWall();
  subscribeCurrentSession();
  subscribeWall(false);
  loadEmotionHistory();
  toast("日期已變更，已切換到今天的打卡資料。");
}

function showView(viewId) {
  document.querySelectorAll(".tab").forEach(tab => tab.classList.toggle("is-active", tab.dataset.view === viewId));
  document.querySelectorAll(".view").forEach(view => view.classList.toggle("is-active", view.id === viewId));
  if (viewId === "wallView") {
    subscribeWall(false);
    loadEmotionHistory();
  }
}

function handleMeterClick(event) {
  const rect = event.currentTarget.getBoundingClientRect();
  const x = clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100);
  const yTop = clamp(((event.clientY - rect.top) / rect.height) * 100, 0, 100);
  const y = 100 - yTop;
  const quadrant = getQuadrant(x, y);
  state.selected = { x: Math.round(x), y: Math.round(y), quadrant };
  state.selectedWeatherId = null;
  state.selectedWords = [];
  renderSelectedPoint();
  renderRecommendedWords();
}

function renderWeatherCards() {
  const box = $("#weatherCardGrid");
  if (!box) return;
  box.innerHTML = "";
  weatherCards.forEach(card => {
    const btn = document.createElement("button");
    btn.className = `weather-card ${card.id}`;
    btn.type = "button";
    btn.dataset.weatherId = card.id;
    btn.innerHTML = `
      <span class="weather-visual" aria-hidden="true"></span>
      <b>${escapeHtml(card.title)}</b>
      <small>${escapeHtml(card.caption)}</small>
    `;
    btn.addEventListener("click", () => selectWeatherCard(card.id));
    box.appendChild(btn);
  });
}

function selectWeatherCard(cardId) {
  const card = getWeatherCard(cardId);
  if (!card) return;
  state.selected = {
    x: card.x,
    y: card.y,
    quadrant: card.quadrant,
    weatherId: card.id
  };
  state.selectedWeatherId = card.id;
  state.selectedWords = [];
  renderSelectedPoint();
  renderRecommendedWords();
  renderWeatherSelection();
}

function renderWeatherSelection() {
  document.querySelectorAll(".weather-card").forEach(btn => {
    btn.classList.toggle("is-selected", btn.dataset.weatherId === state.selectedWeatherId);
  });
}

function renderSelectedPoint() {
  const dot = $("#selectedDot");
  if (!state.selected) {
    dot.hidden = true;
    $("#quadrantLabel").textContent = "尚未選擇";
    $("#coordLabel").textContent = isWeatherMode()
      ? "請先選一張心情天氣卡"
      : "請在儀表板上點一個位置";
    renderWeatherSelection();
    return;
  }
  dot.hidden = false;
  dot.style.left = `${state.selected.x}%`;
  dot.style.top = `${100 - state.selected.y}%`;
  $("#quadrantLabel").textContent = quadrantMeta[state.selected.quadrant].label;
  $("#coordLabel").textContent = describeSelection(state.selected);
  renderWeatherSelection();
}

function renderRecommendedWords() {
  const box = $("#wordChips");
  box.innerHTML = "";
  if (!state.selected) {
    box.innerHTML = isWeatherMode()
      ? "<p class='hint'>先選一張心情天氣卡，這裡會出現簡單心情詞。</p>"
      : "<p class='hint'>先在情緒儀表板上點選位置，這裡會出現推薦詞彙。</p>";
    return;
  }

  const words = getRecommendedWords(state.selected);
  words.forEach(word => {
    const btn = document.createElement("button");
    btn.className = "word-chip";
    btn.type = "button";
    btn.textContent = word;
    btn.classList.toggle("is-selected", state.selectedWords.includes(word));
    btn.addEventListener("click", () => toggleWord(word));
    box.appendChild(btn);
  });
}

function subscribeCurrentSession() {
  if (state.unsubSession) {
    state.unsubSession();
    state.unsubSession = null;
  }
  if (!firebaseReady) {
    loadDemoData();
    return;
  }

  const ref = sessionRef(state.classId, state.sessionId);
  state.unsubSession = onSnapshot(ref, snap => {
    if (snap.exists()) {
      state.session = normalizeSession(snap.data());
      updateSessionUi();
      setSessionSaveStatus("已同步 Firebase 設定。", "saved");
    } else {
      updateSessionUi();
      setSessionSaveStatus("尚未建立今日活動設定，請教師登入後按「建立 / 更新活動」。", "dirty");
    }
  }, error => {
    setSessionSaveStatus("班級設定同步失敗，請重新整理或檢查權限。", "error");
    toast(error.message || "班級設定同步失敗。");
  });
}

function renderSeatGrid() {
  const box = $("#seatGrid");
  const classSize = clamp(Number(state.session.classSize) || 30, 1, 99);
  const checkedBySeat = new Map(state.publicEntries.map(entry => [Number(entry.seatNo), entry]));
  box.innerHTML = "";
  for (let seat = 1; seat <= classSize; seat += 1) {
    const entry = checkedBySeat.get(seat);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "seat-btn";
    btn.textContent = seat;
    btn.classList.toggle("is-selected", state.selectedSeat === seat);
    if (entry?.quadrant) {
      btn.classList.add("is-checked", entry.quadrant);
      btn.title = `${seat}號已打卡：${entry.emotionWords.join("、")}`;
    } else {
      btn.title = `${seat}號尚未打卡`;
    }
    btn.addEventListener("click", () => selectSeat(seat));
    box.appendChild(btn);
  }
  updateSeatHint();
}

function selectSeat(seatNo) {
  state.selectedSeat = seatNo;
  const existing = state.publicEntries.find(entry => Number(entry.seatNo) === seatNo);
  if (existing) {
    state.selected = {
      x: Number(existing.x),
      y: Number(existing.y),
      quadrant: existing.quadrant || getQuadrant(Number(existing.x), Number(existing.y)),
      weatherId: existing.weatherId || null
    };
    state.selectedWeatherId = existing.weatherId || null;
    state.selectedWords = [...(existing.emotionWords || [])].slice(0, 3);
    $("#supportFromSeat").value = seatNo;
    toast(`${seatNo}號已打卡，可重新調整情緒。`);
  } else {
    state.selected = null;
    state.selectedWeatherId = null;
    state.selectedWords = [];
    $("#messageInput").value = "";
    $("#needInput").value = "";
    $("#supportFromSeat").value = seatNo;
  }
  renderSeatGrid();
  renderSelectedPoint();
  renderRecommendedWords();
}

function updateSeatHint() {
  const done = state.publicEntries.length;
  const total = clamp(Number(state.session.classSize) || 30, 1, 99);
  $("#seatHint").textContent = state.selectedSeat
    ? `目前選擇 ${state.selectedSeat} 號。已打卡 ${done} / ${total} 人。`
    : `請先點選自己的座號。已打卡 ${done} / ${total} 人。`;
}

function toggleWord(word) {
  if (state.selectedWords.includes(word)) {
    state.selectedWords = state.selectedWords.filter(item => item !== word);
  } else if (state.selectedWords.length < 3) {
    state.selectedWords.push(word);
  } else {
    toast("最多選 3 個情緒詞。");
  }
  renderRecommendedWords();
}

function getRecommendedWords(selected) {
  if (selected.weatherId) {
    return getWeatherCard(selected.weatherId)?.words || [];
  }
  const mode = state.session.vocabMode || "simple";
  const gradeBand = state.session.gradeBand || "middle";
  if (mode === "simple") {
    return simpleWords[selected.quadrant][gradeBand] || simpleWords[selected.quadrant].middle;
  }
  if (gradeBand === "lower") {
    return simpleWords[selected.quadrant].lower;
  }

  const col = clamp(Math.ceil(selected.x / 10), 1, 10) - 1;
  const row = 10 - clamp(Math.ceil(selected.y / 10), 1, 10);
  const nearby = [];
  for (let r = row - 1; r <= row + 1; r += 1) {
    for (let c = col - 1; c <= col + 1; c += 1) {
      if (fullGrid[r]?.[c]) nearby.push(fullGrid[r][c].trim());
    }
  }
  const fallback = simpleWords[selected.quadrant][gradeBand] || [];
  return [...new Set([...nearby, ...fallback])].slice(0, 12);
}

async function submitCheckin() {
  const seatNo = Number(state.selectedSeat);
  if (!state.selected) return toast(isWeatherMode() ? "請先選一張心情天氣卡。" : "請先在情緒儀表板上點選位置。");
  if (!Number.isInteger(seatNo) || seatNo < 1 || seatNo > 99) return toast("請先點選自己的座號。");
  if (state.selectedWords.length < 1) return toast("請至少選 1 個情緒詞。");

  const entry = {
    seatNo,
    x: state.selected.x,
    y: state.selected.y,
    quadrant: state.selected.quadrant,
    weatherId: state.selected.weatherId || "",
    emotionWords: state.selectedWords,
    supportCount: 0,
    updatedAt: new Date().toISOString()
  };
  const privateEntry = {
    ...entry,
    studentMessage: sanitize($("#messageInput").value, 120),
    needText: sanitize($("#needInput").value, 60)
  };

  if (!firebaseReady) {
    upsertLocalEntry(entry, privateEntry);
    toast("示範模式：已更新展示牆。");
    return;
  }

  const checkin = {
    ...privateEntry,
    studentMessage: privateEntry.studentMessage,
    needText: privateEntry.needText,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  const currentPublicSnap = await getDoc(publicEntryRef(state.classId, state.sessionId, seatNo));
  const publicEntry = {
    seatNo,
    x: entry.x,
    y: entry.y,
    quadrant: entry.quadrant,
    weatherId: entry.weatherId,
    emotionWords: entry.emotionWords,
    supportCount: Number(currentPublicSnap.data()?.supportCount) || 0,
    supportCards: Array.isArray(currentPublicSnap.data()?.supportCards) ? currentPublicSnap.data().supportCards.slice(0, 3) : [],
    updatedAt: serverTimestamp()
  };

  await setDoc(checkinRef(state.classId, state.sessionId, seatNo), checkin, { merge: true });
  await setDoc(publicEntryRef(state.classId, state.sessionId, seatNo), publicEntry, { merge: true });
  toast("已送出，展示牆會即時更新。");
}

function upsertLocalEntry(publicEntry, privateEntry) {
  state.publicEntries = state.publicEntries.filter(item => item.seatNo !== publicEntry.seatNo).concat(publicEntry);
  state.teacherRows = state.teacherRows.filter(item => item.seatNo !== privateEntry.seatNo).concat(privateEntry);
  saveLocalDemo();
  updateWall();
  renderTeacherRows();
}

function subscribeWall(forceToast) {
  if (state.unsubWall) {
    state.unsubWall();
    state.unsubWall = null;
  }

  if (!firebaseReady) {
    loadDemoData();
    updateWall();
    if (forceToast) toast("已重新整理示範展示牆。");
    return;
  }

  const q = query(publicEntriesRef(state.classId, state.sessionId), orderBy("seatNo", "asc"));
  state.unsubWall = onSnapshot(q, snap => {
    state.publicEntries = snap.docs.map(docSnap => normalizePublicEntry(docSnap.data()));
    updateWall();
    if (isConfiguredTeacher()) loadTeacherData({ silent: true });
    loadEmotionHistory();
  }, error => {
    toast(error.message || "展示牆讀取失敗。");
  });
  if (forceToast) toast("正在同步展示牆。");
}

function updateWall() {
  const entries = [...state.publicEntries].sort((a, b) => a.seatNo - b.seatNo);
  $("#wallTitle").textContent = `${state.session.className || state.classId} 情緒天氣`;
  const counts = { yellow: 0, green: 0, blue: 0, red: 0 };
  entries.forEach(entry => {
    if (counts[entry.quadrant] !== undefined) counts[entry.quadrant] += 1;
  });
  $("#yellowCount").textContent = counts.yellow;
  $("#greenCount").textContent = counts.green;
  $("#blueCount").textContent = counts.blue;
  $("#redCount").textContent = counts.red;
  renderPublicMeter(entries);
  renderTopWords(entries);
  renderSeatGrid();
  renderTeacherRows();
}

function renderPublicMeter(entries) {
  const meter = $("#publicMeter");
  meter.innerHTML = "";
  groupPublicEntries(entries).forEach(group => {
    const entry = group.entries[0];
    const dot = document.createElement("button");
    dot.className = `public-dot${group.entries.length > 1 ? " is-group" : ""}${group.mixedQuadrants ? " is-mixed" : ""}`;
    dot.type = "button";
    dot.style.left = `${group.x}%`;
    dot.style.top = `${100 - group.y}%`;
    dot.style.background = group.mixedQuadrants ? "#6f6c63" : quadrantMeta[group.quadrant]?.color || "#333";
    dot.textContent = group.entries.length > 1
      ? `${group.entries.length}人`
      : (entry.quadrant === "unknown" ? `${entry.seatNo}?` : entry.seatNo);
    dot.title = group.entries.length > 1
      ? `${group.entries.length}人：${group.entries.map(item => `${item.seatNo}號`).join("、")}`
      : `${entry.seatNo}號：${entry.emotionWords.join("、")}`;
    dot.addEventListener("click", () => {
      if (group.entries.length > 1) {
        openGroupModal(group);
      } else {
        openStudentModal(entry);
      }
    });
    meter.appendChild(dot);
  });
}

function groupPublicEntries(entries) {
  const groups = [];
  const threshold = 3;
  [...entries].sort((a, b) => a.seatNo - b.seatNo).forEach(entry => {
    const match = groups.find(group => Math.abs(group.x - entry.x) <= threshold && Math.abs(group.y - entry.y) <= threshold);
    if (match) {
      match.entries.push(entry);
      match.x = Math.round(match.entries.reduce((sum, item) => sum + item.x, 0) / match.entries.length);
      match.y = Math.round(match.entries.reduce((sum, item) => sum + item.y, 0) / match.entries.length);
    } else {
      groups.push({ x: entry.x, y: entry.y, entries: [entry] });
    }
  });
  groups.forEach(group => {
    const quadrantCounts = group.entries.reduce((counts, entry) => {
      counts[entry.quadrant] = (counts[entry.quadrant] || 0) + 1;
      return counts;
    }, {});
    group.quadrant = Object.entries(quadrantCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || group.entries[0]?.quadrant;
    group.mixedQuadrants = Object.keys(quadrantCounts).length > 1;
  });
  return groups;
}

function openStudentModal(entry) {
  $("#modalSeatTitle").textContent = `${entry.seatNo} 號`;
  $("#modalMoodInfo").innerHTML = `
    <span class="modal-chip">${escapeHtml(quadrantMeta[entry.quadrant]?.label || entry.quadrant)}</span>
    ${entry.weatherId ? `<span class="modal-chip">${escapeHtml(getWeatherCard(entry.weatherId)?.title || entry.weatherId)}</span>` : ""}
    <p>${escapeHtml((entry.emotionWords || []).join("、") || "尚未選擇情緒詞")}</p>
  `;
  const supportIds = Array.isArray(entry.supportCards) ? entry.supportCards : [];
  $("#modalSupportList").innerHTML = supportIds.length
    ? supportIds.map(id => `<span class="support-card">${escapeHtml(resolveSupportText(id))}</span>`).join("")
    : "<p class='hint'>目前還沒有收到支持句。</p>";
  $("#studentModal").hidden = false;
}

function openGroupModal(group) {
  const sortedEntries = [...group.entries].sort((a, b) => a.seatNo - b.seatNo);
  $("#modalSeatTitle").textContent = `同一個心情位置：${sortedEntries.length} 人`;
  $("#modalMoodInfo").innerHTML = `
    <span class="modal-chip">${escapeHtml(group.mixedQuadrants ? "多種情緒區" : quadrantMeta[group.quadrant]?.label || group.quadrant)}</span>
    <p>這些座號在展示牆上的位置很接近。</p>
    <div class="group-entry-list">
      ${sortedEntries.map(entry => `
        <article class="group-entry">
          <b>${entry.seatNo} 號</b>
          <span>${escapeHtml(quadrantMeta[entry.quadrant]?.label || entry.quadrant)}</span>
          ${entry.weatherId ? `<span>${escapeHtml(getWeatherCard(entry.weatherId)?.title || entry.weatherId)}</span>` : ""}
          <p>${escapeHtml((entry.emotionWords || []).join("、") || "尚未選擇情緒詞")}</p>
          <small>${renderSupportSummary(entry)}</small>
        </article>
      `).join("")}
    </div>
  `;
  $("#modalSupportList").innerHTML = "<p class='hint'>支持句仍可用展示牆右側的「給座號」送給指定同學。</p>";
  $("#studentModal").hidden = false;
}

function renderSupportSummary(entry) {
  const supportIds = Array.isArray(entry.supportCards) ? entry.supportCards : [];
  return supportIds.length
    ? `收到支持：${supportIds.map(id => resolveSupportText(id)).join("、")}`
    : "目前還沒有收到支持句";
}

function closeStudentModal() {
  $("#studentModal").hidden = true;
}

function renderTopWords(entries) {
  const counts = new Map();
  entries.flatMap(entry => entry.emotionWords || []).forEach(word => {
    counts.set(word, (counts.get(word) || 0) + 1);
  });
  const list = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  $("#topWords").innerHTML = list.length
    ? list.map(([word, count]) => `<li>${escapeHtml(word)}：${count} 人</li>`).join("")
    : "<li>尚無情緒詞資料</li>";
}

async function loadEmotionHistory() {
  const dates = recentDateKeys(7);
  if (!firebaseReady) {
    state.history = dates.map(dateKey => {
      const entries = dateKey === state.sessionId ? state.publicEntries : [];
      return summarizeEntriesByQuadrant(dateKey, entries);
    });
    renderHistoryChart();
    return;
  }

  try {
    const rows = await Promise.all(dates.map(async dateKey => {
      const snap = await getDocs(publicEntriesRef(state.classId, dateKey));
      return summarizeEntriesByQuadrant(dateKey, snap.docs.map(docSnap => normalizePublicEntry(docSnap.data())));
    }));
    state.history = rows;
    renderHistoryChart();
  } catch (error) {
    $("#historyChart").innerHTML = `<p class="hint">${escapeHtml(error.message || "情緒變化資料讀取失敗。")}</p>`;
  }
}

function summarizeEntriesByQuadrant(dateKey, entries) {
  const counts = { yellow: 0, green: 0, blue: 0, red: 0 };
  entries.forEach(entry => {
    if (counts[entry.quadrant] !== undefined) counts[entry.quadrant] += 1;
  });
  const quadrantTotal = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return {
    dateKey,
    counts,
    total: entries.length,
    quadrantTotal
  };
}

function renderHistoryChart() {
  const box = $("#historyChart");
  if (!box) return;
  const rows = state.history || [];
  box.innerHTML = "";

  const legend = document.createElement("div");
  legend.className = "history-legend";
  legend.innerHTML = `
    <span><i class="legend-dot yellow"></i>黃區</span>
    <span><i class="legend-dot green"></i>綠區</span>
    <span><i class="legend-dot blue"></i>藍區</span>
    <span><i class="legend-dot red"></i>紅區</span>
  `;
  box.appendChild(legend);

  rows.forEach(row => {
    const line = document.createElement("div");
    line.className = "history-row";

    const date = document.createElement("div");
    date.className = "history-date";
    date.textContent = shortDateLabel(row.dateKey);

    const bar = document.createElement("div");
    bar.className = "history-bar";
    ["yellow", "green", "blue", "red"].forEach(quadrant => {
      const segment = document.createElement("span");
      segment.className = `history-segment ${quadrant}`;
      const count = row.counts[quadrant] || 0;
      segment.style.width = row.quadrantTotal ? `${Math.max(4, (count / row.quadrantTotal) * 100)}%` : "0";
      segment.title = `${quadrantMeta[quadrant].label}：${count} 人`;
      bar.appendChild(segment);
    });

    const total = document.createElement("div");
    total.className = "history-total";
    total.textContent = `${row.total} 人`;

    line.append(date, bar, total);
    box.appendChild(line);
  });
}

function renderSupportCards() {
  const box = $("#supportCards");
  box.innerHTML = "";
  supportCards.forEach(card => {
    const btn = document.createElement("button");
    btn.className = "support-card";
    btn.type = "button";
    btn.textContent = card.text;
    btn.addEventListener("click", () => sendSupport(card.id));
    box.appendChild(btn);
  });
}

function resolveSupportText(cardId) {
  return supportCards.find(card => card.id === cardId)?.text || "收到一張支持卡";
}

async function sendSupport(cardId) {
  const fromSeat = Number($("#supportFromSeat").value);
  const toSeat = Number($("#supportToSeat").value);
  if (!Number.isInteger(fromSeat) || !Number.isInteger(toSeat)) return toast("請輸入我的座號與想支持的座號。");
  if (fromSeat === toSeat) return toast("請選一位同學送出支持。");

  if (!firebaseReady) {
    const entry = state.publicEntries.find(item => item.seatNo === toSeat);
    if (entry) {
      entry.supportCount = (entry.supportCount || 0) + 1;
      entry.supportCards = [cardId, ...(entry.supportCards || [])].slice(0, 3);
    }
    updateWall();
    saveLocalDemo();
    toast("已送出支持句卡。");
    return;
  }

  const supportDoc = doc(collection(state.db, "classes", state.classId, "sessions", state.sessionId, "supports"));
  await runTransaction(state.db, async tx => {
    const publicRef = publicEntryRef(state.classId, state.sessionId, toSeat);
    const publicSnap = await tx.get(publicRef);
    const currentCards = Array.isArray(publicSnap.data()?.supportCards) ? publicSnap.data().supportCards : [];
    tx.set(supportDoc, {
      fromSeat,
      toSeat,
      supportCardId: cardId,
      createdAt: serverTimestamp()
    });
    tx.update(publicRef, {
      supportCount: increment(1),
      supportCards: [cardId, ...currentCards].slice(0, 3),
      updatedAt: serverTimestamp()
    });
  });
  toast("已送出支持句卡。");
}

async function teacherLogin() {
  if (!firebaseReady) return toast("請先填入 firebase-config.js。");
  const result = await signInWithPopup(state.auth, new GoogleAuthProvider());
  const email = result.user?.email || "";
  if (adminEmails.length && !adminEmails.includes(email)) {
    toast("這個帳號不在本機教師白名單，仍需通過 Firestore 班級教師清單。");
  }
}

async function teacherLogout() {
  if (!state.auth) return;
  await signOut(state.auth);
}

function updateAuthUi() {
  const loggedIn = Boolean(state.user);
  const allowed = isConfiguredTeacher();
  $("#teacherLoginBtn").hidden = loggedIn;
  $("#teacherLogoutBtn").hidden = !loggedIn;
  $("#teacherEmail").textContent = loggedIn
    ? (allowed ? `已登入：${state.user.email}` : `此帳號沒有管理權限：${state.user.email}`)
    : "尚未登入。";
  document.querySelectorAll(".teacher-private").forEach(el => {
    el.hidden = !allowed;
  });
  const gate = $("#teacherGate");
  if (gate) {
    gate.hidden = allowed;
    gate.querySelector(".hint").textContent = loggedIn
      ? "此帳號不在教師名單中，因此不顯示管理資料。"
      : "登入成功後會顯示班級設定、完整打卡資料與匯出工具。";
  }
}

function isConfiguredTeacher() {
  if (!state.user?.email) return false;
  return adminEmails.length === 0 || adminEmails.includes(state.user.email);
}

function markSessionDirty() {
  if (state.applyingSessionUpdate) return;
  setSessionSaveStatus(firebaseReady ? "尚未儲存，請按「建立 / 更新活動」。" : "示範模式：尚未更新本機設定。", "dirty");
}

function setSessionSaveStatus(message, status = "") {
  const box = $("#sessionSaveStatus");
  if (!box) return;
  box.textContent = message;
  box.dataset.status = status;
}

async function saveTeacherSession(options = {}) {
  const classId = cleanId($("#teacherClassId").value);
  const sessionId = cleanId($("#teacherSessionId").value);
  if (!classId || !sessionId) return toast("缺少內部班級設定。");

  const session = {
    className: sanitize($("#teacherClassName").value, 40) || classId,
    classSize: clamp(Number($("#teacherClassSize").value) || 30, 1, 99),
    vocabMode: $("#teacherVocabMode").value,
    gradeBand: $("#teacherGradeBand").value,
    lowerDisplayMode: $("#teacherLowerDisplayMode").value,
    open: true
  };

  state.classId = classId;
  state.sessionId = sessionId;
  state.session = session;
  updateSessionUi();

  if (!firebaseReady) {
    saveLocalDemo();
    setSessionSaveStatus("示範模式：已更新本機設定，但不會跨瀏覽器同步。", "dirty");
    if (!options.silent) toast("示範模式：已更新本機活動設定。");
    return;
  }
  if (!state.user?.email) return toast("請先用教師 Google 帳號登入。");

  try {
    setSessionSaveStatus("正在儲存到 Firebase...", "saving");
    await setDoc(classRef(classId), {
      className: session.className,
      classSize: session.classSize,
      teacherEmails: [state.user.email],
      updatedAt: serverTimestamp()
    }, { merge: true });
    await setDoc(sessionRef(classId, sessionId), {
      ...session,
      updatedAt: serverTimestamp()
    }, { merge: true });
    if (isConfiguredTeacher()) await loadTeacherData({ silent: true });
    setSessionSaveStatus("已儲存到 Firebase，學生端會自動同步。", "saved");
    if (!options.silent) toast("已儲存到 Firebase，學生端會自動同步。");
  } catch (error) {
    setSessionSaveStatus("儲存失敗，請檢查網路或教師權限。", "error");
    toast(error.message || "活動設定儲存失敗。");
  }
}

async function loadTeacherData(options = {}) {
  const classId = cleanId($("#teacherClassId").value);
  const sessionId = cleanId($("#teacherSessionId").value);
  if (!classId || !sessionId) return toast("缺少內部班級設定。");
  state.classId = classId;
  state.sessionId = sessionId;

  if (!firebaseReady) {
    loadDemoData();
    renderTeacherRows();
    if (!options.silent) toast("已讀取示範教師資料。");
    return;
  }
  if (!state.user?.email) return toast("請先用教師 Google 帳號登入。");

  try {
    const snap = await getDocs(query(checkinsRef(classId, sessionId), orderBy("seatNo", "asc")));
    state.teacherRows = snap.docs.map(docSnap => normalizeTeacherEntry(docSnap.data()));
    renderTeacherRows();
    if (!options.silent) toast("已重新讀取今天完整打卡資料。");
  } catch (error) {
    state.teacherRows = [];
    renderTeacherRows();
    const status = $("#teacherDataStatus");
    if (status) status.textContent = error.message || "完整資料讀取失敗，請檢查教師權限。";
    if (!options.silent) toast(error.message || "完整資料讀取失敗。");
  }
}

async function clearTodayData() {
  const classId = cleanId($("#teacherClassId").value);
  const sessionId = cleanId($("#teacherSessionId").value) || todayKey();
  if (!confirm(`確定清空 ${sessionId} 的今日打卡嗎？這只會刪除今天的情緒點、完整留言與支持句，不會刪班級設定。`)) {
    return;
  }

  if (!firebaseReady) {
    state.publicEntries = [];
    state.teacherRows = [];
    state.selected = null;
    state.selectedWeatherId = null;
    state.selectedWords = [];
    state.selectedSeat = null;
    saveLocalDemo();
    updateWall();
    renderTeacherRows();
    renderSelectedPoint();
    renderRecommendedWords();
    toast("示範模式：已清空今日打卡。");
    return;
  }
  if (!state.user?.email) return toast("請先用教師 Google 帳號登入。");

  const groups = [
    await getDocs(checkinsRef(classId, sessionId)),
    await getDocs(publicEntriesRef(classId, sessionId)),
    await getDocs(supportsRef(classId, sessionId))
  ];
  const deletes = groups.flatMap(snap => snap.docs.map(docSnap => deleteDoc(docSnap.ref)));
  await Promise.all(deletes);

  state.publicEntries = [];
  state.teacherRows = [];
  state.selected = null;
  state.selectedWeatherId = null;
  state.selectedWords = [];
  state.selectedSeat = null;
  updateWall();
  renderTeacherRows();
  renderSelectedPoint();
  renderRecommendedWords();
  toast("今日打卡已清空，班級設定與其他日期資料已保留。");
}

function renderTeacherRows() {
  const rows = [...state.teacherRows].sort((a, b) => a.seatNo - b.seatNo);
  const status = $("#teacherDataStatus");
  if (status) {
    if (rows.length) {
      status.textContent = `已讀取 ${state.sessionId} 的完整打卡資料，共 ${rows.length} 筆。`;
    } else if (state.publicEntries.length) {
      status.textContent = "展示牆已有打卡，但完整留言資料尚未讀到，請重新整理或檢查權限。";
    } else {
      status.textContent = "今天尚無完整打卡資料。";
    }
  }
  $("#teacherRows").innerHTML = rows.length ? rows.map(row => `
    <tr>
      <td>${row.seatNo}</td>
      <td>${escapeHtml(quadrantMeta[row.quadrant]?.label || row.quadrant)}</td>
      <td>${escapeHtml(getWeatherCard(row.weatherId)?.title || "")}</td>
      <td>${escapeHtml((row.emotionWords || []).join("、"))}</td>
      <td>${escapeHtml(row.studentMessage || "")}</td>
      <td>${escapeHtml(row.needText || "")}</td>
      <td>${escapeHtml(formatTime(row.updatedAt))}</td>
    </tr>
  `).join("") : "<tr><td colspan='7'>今天尚無完整打卡資料</td></tr>";
  renderRiskSummary(rows);
}

function renderRiskSummary(rows) {
  const riskRows = rows.filter(row => ["red", "blue"].includes(row.quadrant));
  const unknownRows = rows.filter(row => row.quadrant === "unknown");
  const sensitiveWords = ["被忽略", "受傷", "快失控", "絕望", "無望", "被威脅", "孤單", "委屈"];
  const wordRows = rows.filter(row => (row.emotionWords || []).some(word => sensitiveWords.includes(word)));
  const box = $("#riskSummary");
  box.innerHTML = "";
  [
    `紅/藍區學生：${riskRows.length} 位`,
    `問號雲學生：${unknownRows.length} 位`,
    `含關懷詞彙：${wordRows.length} 位`,
    `今日打卡總數：${rows.length} 筆`
  ].forEach(text => {
    const item = document.createElement("div");
    item.className = "risk-pill";
    item.textContent = text;
    box.appendChild(item);
  });
}

function exportCsv() {
  const rows = state.teacherRows;
  if (!rows.length) return toast("目前沒有可匯出的教師資料。");
  const headers = ["seatNo", "quadrant", "weatherId", "emotionWords", "studentMessage", "needText", "x", "y", "updatedAt"];
  const csv = [
    headers.join(","),
    ...rows.map(row => headers.map(key => csvCell(Array.isArray(row[key]) ? row[key].join("、") : row[key] ?? "")).join(","))
  ].join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${state.classId}-${state.sessionId}-emotion-radar.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function renderVocabGrid() {
  const grid = $("#vocabGrid");
  grid.innerHTML = "";
  fullGrid.forEach((row, rowIndex) => {
    row.forEach((word, colIndex) => {
      const cell = document.createElement("div");
      const x = colIndex * 10 + 5;
      const y = 95 - rowIndex * 10;
      const quadrant = getGridQuadrant(colIndex, rowIndex);
      cell.className = "vocab-cell";
      cell.style.background = `color-mix(in srgb, ${getQuadrantFill(quadrant)} 55%, white)`;
      cell.innerHTML = `<b>${escapeHtml(word.trim())}</b><span>愉悅 ${x}｜能量 ${y}</span>`;
      grid.appendChild(cell);
    });
  });
}

function updateSessionUi() {
  state.applyingSessionUpdate = true;
  $("#teacherClassName").value = state.session.className || "";
  $("#teacherClassSize").value = state.session.classSize || 30;
  $("#teacherVocabMode").value = state.session.vocabMode || "simple";
  $("#teacherGradeBand").value = state.session.gradeBand || "middle";
  $("#teacherLowerDisplayMode").value = state.session.lowerDisplayMode || "weather";
  state.applyingSessionUpdate = false;
  const subtitle = $("#classSubtitle");
  if (subtitle) subtitle.textContent = `${state.session.className || "今日"}｜今日情緒天氣`;
  updateStudentInputMode();
  renderSeatGrid();
  renderRecommendedWords();
}

function loadDemoData() {
  const saved = JSON.parse(localStorage.getItem(demoStorageKey()) || "null");
  if (saved) {
    state.session = saved.session || state.session;
    state.publicEntries = saved.publicEntries || [];
    state.teacherRows = saved.teacherRows || [];
  } else {
    state.publicEntries = [
      { seatNo: 3, x: 82, y: 82, quadrant: "yellow", weatherId: "sun", emotionWords: ["開心", "有精神"], supportCount: 1, updatedAt: new Date().toISOString() },
      { seatNo: 8, x: 74, y: 32, quadrant: "green", weatherId: "breeze", emotionWords: ["安心"], supportCount: 2, updatedAt: new Date().toISOString() },
      { seatNo: 12, x: 28, y: 26, quadrant: "blue", weatherId: "rain", emotionWords: ["累累的", "想休息"], supportCount: 0, updatedAt: new Date().toISOString() },
      { seatNo: 19, x: 24, y: 82, quadrant: "red", weatherId: "thunder", emotionWords: ["緊張"], supportCount: 1, updatedAt: new Date().toISOString() }
    ];
    state.publicEntries = state.publicEntries.map(entry => ({
      supportCards: entry.supportCount ? ["cheer"] : [],
      ...entry
    }));
    state.teacherRows = state.publicEntries.map(item => ({
      ...item,
      studentMessage: item.seatNo === 19 ? "等一下要報告，我怕自己講不好。" : "",
      needText: item.seatNo === 12 ? "想安靜一下" : ""
    }));
  }
  updateSessionUi();
}

function saveLocalDemo() {
  localStorage.setItem(demoStorageKey(), JSON.stringify({
    session: state.session,
    publicEntries: state.publicEntries,
    teacherRows: state.teacherRows
  }));
}

function demoStorageKey() {
  return `classEmotionRadarDemo:${state.sessionId || todayKey()}`;
}

function classRef(classId) {
  return doc(state.db, "classes", classId);
}

function sessionRef(classId, sessionId) {
  return doc(state.db, "classes", classId, "sessions", sessionId);
}

function checkinsRef(classId, sessionId) {
  return collection(state.db, "classes", classId, "sessions", sessionId, "checkins");
}

function checkinRef(classId, sessionId, seatNo) {
  return doc(state.db, "classes", classId, "sessions", sessionId, "checkins", String(seatNo));
}

function publicEntriesRef(classId, sessionId) {
  return collection(state.db, "classes", classId, "sessions", sessionId, "publicEntries");
}

function publicEntryRef(classId, sessionId, seatNo) {
  return doc(state.db, "classes", classId, "sessions", sessionId, "publicEntries", String(seatNo));
}

function supportsRef(classId, sessionId) {
  return collection(state.db, "classes", classId, "sessions", sessionId, "supports");
}

function normalizeSession(data) {
  return {
    className: sanitize(data.className, 40) || "班級情緒天氣",
    classSize: clamp(Number(data.classSize) || 30, 1, 99),
    vocabMode: data.vocabMode === "full" ? "full" : "simple",
    gradeBand: ["lower", "middle", "upper"].includes(data.gradeBand) ? data.gradeBand : "middle",
    lowerDisplayMode: data.lowerDisplayMode === "meter" ? "meter" : "weather",
    open: data.open !== false
  };
}

function normalizePublicEntry(data) {
  return {
    seatNo: Number(data.seatNo) || 0,
    x: clamp(Number(data.x) || 50, 0, 100),
    y: clamp(Number(data.y) || 50, 0, 100),
    quadrant: data.quadrant || getQuadrant(Number(data.x) || 50, Number(data.y) || 50),
    weatherId: sanitize(data.weatherId, 20),
    emotionWords: Array.isArray(data.emotionWords) ? data.emotionWords.map(word => sanitize(word, 12)).slice(0, 3) : [],
    supportCount: Number(data.supportCount) || 0,
    supportCards: Array.isArray(data.supportCards) ? data.supportCards.map(id => sanitize(id, 20)).slice(0, 3) : [],
    updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : String(data.updatedAt || "")
  };
}

function normalizeTeacherEntry(data) {
  return {
    ...normalizePublicEntry(data),
    studentMessage: sanitize(data.studentMessage, 120),
    needText: sanitize(data.needText, 60)
  };
}

function getQuadrant(x, y) {
  if (x >= 50 && y >= 50) return "yellow";
  if (x >= 50 && y < 50) return "green";
  if (x < 50 && y < 50) return "blue";
  return "red";
}

function isWeatherMode() {
  return state.session.gradeBand === "lower" && state.session.lowerDisplayMode !== "meter";
}

function updateStudentInputMode() {
  state.session.gradeBand = $("#teacherGradeBand")?.value || state.session.gradeBand || "middle";
  state.session.lowerDisplayMode = $("#teacherLowerDisplayMode")?.value || state.session.lowerDisplayMode || "weather";
  const weatherMode = isWeatherMode();
  const previousMode = updateStudentInputMode.currentMode;
  const nextMode = weatherMode ? "weather" : "meter";
  if (previousMode && previousMode !== nextMode) {
    state.selected = null;
    state.selectedWeatherId = null;
    state.selectedWords = [];
  }
  updateStudentInputMode.currentMode = nextMode;
  const weatherGrid = $("#weatherCardGrid");
  const meterWrap = $(".meter-wrap");
  weatherGrid.hidden = false;
  meterWrap.hidden = false;
  weatherGrid.classList.toggle("is-hidden", !weatherMode);
  meterWrap.classList.toggle("is-hidden", weatherMode);
  $("#moodStepTitle").textContent = weatherMode ? "今天我的心情天氣比較像？" : "我現在比較像哪裡？";
  $("#moodStepHint").textContent = weatherMode
    ? "先選一張最像自己的心情天氣卡，系統會幫你放到情緒區。"
    : "請在情緒儀表板上點一個位置，看看現在比較舒服或不舒服、比較有力或想休息。";
  $("#wordHint").textContent = weatherMode
    ? "可選 1 到 3 個。先選天氣卡，這裡會出現簡單心情詞。"
    : "可選 1 到 3 個。系統會依你點的位置推薦附近詞彙。";
  renderWeatherSelection();
  renderSelectedPoint();
  renderRecommendedWords();
}

function getWeatherCard(cardId) {
  return weatherCards.find(card => card.id === cardId);
}

function getGridQuadrant(colIndex, rowIndex) {
  if (colIndex >= 5 && rowIndex <= 4) return "yellow";
  if (colIndex >= 5 && rowIndex >= 5) return "green";
  if (colIndex <= 4 && rowIndex >= 5) return "blue";
  return "red";
}

function describeSelection(selected) {
  if (selected.weatherId) {
    const card = getWeatherCard(selected.weatherId);
    return card ? `你選了：${card.title}。${card.caption}。` : "你選了一張心情天氣卡。";
  }
  if (selected.quadrant === "unknown") return "你現在還說不出來，這也可以。";
  const feeling = selected.x >= 50 ? "舒服" : "不太舒服";
  const energy = selected.y >= 50 ? "比較有力或激動" : "比較想安靜或休息";
  return `你現在比較像：${feeling}，而且${energy}。`;
}

function getQuadrantFill(quadrant) {
  return {
    yellow: "#f7de8a",
    green: "#b8d9a8",
    blue: "#a9d3dc",
    red: "#efa1a0"
  }[quadrant] || "#eee";
}

function gradeLabel(gradeBand) {
  return { lower: "低年級", middle: "中年級", upper: "高年級" }[gradeBand] || "中年級";
}

function todayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function recentDateKeys(days) {
  const today = new Date();
  return Array.from({ length: days }, (_, index) => {
    const offset = index - (days - 1);
    return todayKey(addDays(today, offset));
  });
}

function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function formatDisplayDate(date) {
  return new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long"
  }).format(date);
}

function shortDateLabel(dateKey) {
  const parts = String(dateKey).split("-");
  if (parts.length !== 3) return dateKey;
  return `${Number(parts[1])}/${Number(parts[2])}`;
}

function cleanId(value) {
  return String(value || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 32);
}

function sanitize(value, maxLength) {
  return String(value || "").replace(/[<>]/g, "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, maxLength);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function csvCell(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function formatTime(value) {
  if (!value) return "";
  if (value.toDate) return value.toDate().toLocaleString("zh-TW");
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("zh-TW");
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function $(selector) {
  return document.querySelector(selector);
}

function toast(message) {
  const box = $("#toast");
  box.textContent = message;
  box.classList.add("is-visible");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => box.classList.remove("is-visible"), 2800);
}
