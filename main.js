const SUPABASE_URL = window.SUPABASE_URL || "";
const SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY || "";
const STATE_TABLE = "app_state";
const STATE_KEY = "quiz_portal_state";
const LOCAL_STORAGE_KEY = "quiz_portal_state_local";

const defaultData = {
  admins: [
    {
      id: "admin-root",
      email: "admin@quiz.vn",
      password: "Admin@123",
      firstName: "Quản trị",
      lastName: "Viên",
      role: "admin",
    },
  ],
  teachers: [],
  quizzes: [],
  submissions: [],
  supports: [],
  studentProfiles: [],
  subjects: [
    "Toán",
    "Ngữ văn",
    "Tiếng Anh",
    "Vật lý",
    "Hóa học",
    "Sinh học",
    "Lịch sử",
    "Địa lý",
    "Tin học",
  ],
  classes: [
    "Lớp 1",
    "Lớp 2",
    "Lớp 3",
    "Lớp 4",
    "Lớp 5",
    "Lớp 6",
    "Lớp 7",
    "Lớp 8",
    "Lớp 9",
    "Lớp 10",
    "Lớp 11",
    "Lớp 12",
  ],
};

const state = {
  data: clone(defaultData),
  storageStatus: "loading",
  currentUser: null,
  currentView: "home",
  selectedHomeSubject: "",
  selectedHomeClass: "",
  selectedTeacherResultsQuizId: "",
  selectedStudentQuizId: "",
  currentAttempt: null,
  toastTimer: null,
  fallbackReason: null,
  localHistory: [],
};

const el = {
  main: document.getElementById("main-app"),
  navbarAuthBtn: document.getElementById("navbar-auth-btn"),
  quizNavLink: document.getElementById("quiz-nav-link"),
  teacherAreaLink: document.getElementById("teacher-area-link"),
  adminAreaLink: document.getElementById("admin-area-link"),
  historyNavLink: document.getElementById("history-nav-link"),
  homeQuizList: document.getElementById("home-quiz-list"),
  homeSubjectButtons: document.getElementById("home-subject-buttons"),
  homeClassButtons: document.getElementById("home-class-buttons"),
  historyList: document.getElementById("history-list"),
  studentQuizList: document.getElementById("student-quiz-list"),
  authWrapper: document.getElementById("auth-wrapper"),
  teacherGreeting: document.getElementById("teacher-greeting"),
  adminGreeting: document.getElementById("admin-greeting"),
  teacherLibraryList: document.getElementById("teacher-library-list"),
  teacherQuizSummaryList: document.getElementById("teacher-quiz-summary-list"),
  teacherResultsList: document.getElementById("teacher-results-list"),
  supportLog: document.getElementById("support-log"),
  adminTeachersList: document.getElementById("admin-teachers-list"),
  adminQuizzesList: document.getElementById("admin-quizzes-list"),
  adminSupportList: document.getElementById("admin-support-list"),
  adminSubjectList: document.getElementById("admin-subject-list"),
  adminClassList: document.getElementById("admin-class-list"),
  quizSection: document.getElementById("quiz-section"),
  quizBox: document.querySelector(".quiz-box"),
  resultBox: document.querySelector(".result-box"),
  quizWebsiteTitle: document.getElementById("quiz-website-title"),
  questionText: document.querySelector(".question-text"),
  optionList: document.querySelector(".option-list"),
  questionTotal: document.querySelector(".question-total"),
  headerScore: document.querySelector(".header-score"),
  goHomeBtn: document.querySelector(".goHome-btn"),
  quizActions: document.getElementById("quiz-actions"),
  circularProgress: document.querySelector(".circular-progress"),
  progressValue: document.querySelector(".progress-value"),
  scoreText: document.querySelector(".score-text"),
  resultSummaryGrid: document.getElementById("result-summary-grid"),
  resultAnalysis: document.getElementById("result-analysis"),
  resultReviewList: document.getElementById("result-review-list"),
  resultRecommendations: document.getElementById("result-recommendations"),
  studentQuizModal: document.getElementById("student-quiz-modal"),
  studentModalTitle: document.getElementById("student-modal-title"),
  studentModalSubtitle: document.getElementById("student-modal-subtitle"),
  closeStudentModal: document.getElementById("close-student-modal"),
  bulkQuestionsPreview: document.getElementById("bulk-questions-preview"),
  toast: document.getElementById("toast"),
};

const storage = createStorage();
let saveQueue = Promise.resolve();

boot();

async function boot() {
  console.log("Khởi động web");
  const fallback = loadLocalState();
  state.data = normalizeData(fallback);
  ensureDefaultQuiz();
  bindEvents();
  renderAll();
  showView("home");

  console.log("Loại:", storage ? "Supabase" : "localStorage");

  try {
    const remoteDataPromise = loadData();
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Supabase chạy sau 5 giây")), 5000),
    );
    const remoteData = await Promise.race([remoteDataPromise, timeoutPromise]);
    state.data = normalizeData(remoteData);
    ensureDefaultQuiz();
    renderAll();
    console.log("✓");
  } catch (err) {
    console.warn("⚠:", err.message);
    state.storageStatus = "local";
    updateStorageStatus();
  }
}

function createStorage() {
  if (location.protocol === "file:") {
    console.log("Không thể dùng Supabase");
    state.fallbackReason = "File protocol detected";
    return null;
  }

  if (!window.supabase) {
    console.warn("⚠ Sử dụng localStorage");
    state.fallbackReason = "Supabase library not loaded";
    return null;
  }

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn("⚠ Sử dụng localStorage");
    state.fallbackReason = "Supabase keys missing";
    return null;
  }

  try {
    const client = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY,
    );
    console.log("✓ Kết nối thành công");
    return client;
  } catch (err) {
    console.error("❌ Lỗi Supabase:", err);
    state.fallbackReason = `Supabase error: ${err.message}`;
    return null;
  }
}

async function loadData() {
  const fallback = loadLocalState();
  if (!storage) {
    state.storageStatus = "local";
    updateStorageStatus();
    return fallback;
  }
  try {
    const { data, error } = await storage
      .from(STATE_TABLE)
      .select("payload")
      .eq("key", STATE_KEY)
      .maybeSingle();
    if (error) throw error;
    if (data?.payload) {
      state.storageStatus = "ready";
      saveLocalState(data.payload);
      console.log("✓");
      return data.payload;
    }
    console.log("📝");
    state.storageStatus = "ready";
    await persistRemote(fallback);
    return fallback;
  } catch (err) {
    console.error("❌ error:", err.message);
    state.storageStatus = "local";
    return fallback;
  }
}

function saveData() {
  state.data = normalizeData(state.data);
  saveLocalState(state.data);
  if (!storage) {
    state.storageStatus = "local";
    updateStorageStatus();
    return Promise.resolve();
  }
  saveQueue = saveQueue
    .then(() => persistRemote(state.data))
    .catch(() => {
      state.storageStatus = "local";
      updateStorageStatus();
    });
  return saveQueue;
}

async function persistRemote(payload) {
  const { error } = await storage
    .from(STATE_TABLE)
    .upsert(
      { key: STATE_KEY, payload, updated_at: new Date().toISOString() },
      { onConflict: "key" },
    );
  if (error) throw error;
  state.storageStatus = "ready";
  updateStorageStatus();
}

function loadLocalState() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : clone(defaultData);
  } catch {
    return clone(defaultData);
  }
}

function ensureDefaultQuiz() {
  const quizzesMeta =
    typeof defaultQuizzes !== "undefined" ? defaultQuizzes : [];
  if (!Array.isArray(quizzesMeta) || quizzesMeta.length === 0) {
    console.warn("⚠ Không tìm thấy quiz mẫu");
    return false;
  }

  let changed = false;

  for (const quizMeta of quizzesMeta) {
    const existing = state.data.quizzes.find((q) => q.id === quizMeta.id);

    if (existing) {
      let wasUpdated = false;
      if (!Array.isArray(existing.questions) || !existing.questions.length) {
        existing.questions = quizMeta.questions;
        wasUpdated = true;
      }
      if (existing.questions.length !== quizMeta.questions.length) {
        existing.questions = quizMeta.questions;
        wasUpdated = true;
      }
      if (!existing.visibility) {
        existing.visibility = quizMeta.isAdmin ? "private" : "public";
        wasUpdated = true;
      }
      if (!existing.title) {
        existing.title = quizMeta.title;
        wasUpdated = true;
      }
      if (!existing.subject) {
        existing.subject = quizMeta.subject;
        wasUpdated = true;
      }
      if (!existing.className) {
        existing.className = quizMeta.className;
        wasUpdated = true;
      }
      if (wasUpdated) {
        console.warn(`⚠ [${quizMeta.id}] Cập nhật quiz từ questions.js`);
        changed = true;
      }
      console.log(
        `✓ Quiz ${quizMeta.id} đã tồn tại với ${existing.questions.length} câu`,
      );
    } else {
      const newQuiz = {
        id: quizMeta.id,
        title: quizMeta.title,
        subject: quizMeta.subject,
        className: quizMeta.className,
        visibility: quizMeta.isAdmin ? "private" : "public",
        teacherId: quizMeta.createdBy || "admin-root",
        teacherName: "Quản trị viên",
        questions: quizMeta.questions,
        createdAt: new Date().toISOString(),
        isAdminQuiz: quizMeta.isAdmin || false,
      };
      state.data.quizzes.push(newQuiz);
      console.log(
        `➕ Thêm quiz ${quizMeta.id} với ${quizMeta.questions.length} câu`,
      );
      changed = true;
    }
  }

  if (changed) saveLocalState(state.data);
  return changed;
}

function saveLocalState(payload) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
  } catch {}
}

function normalizeData(raw) {
  const data = { ...clone(defaultData), ...(raw || {}) };
  data.admins =
    Array.isArray(data.admins) && data.admins.length
      ? data.admins
      : clone(defaultData.admins);
  data.admins = data.admins.map((item) => ({
    ...item,
    email: String(item.email || "")
      .trim()
      .toLowerCase(),
    role: "admin",
  }));
  if (!data.admins.some((item) => item.email === "admin@quiz.vn"))
    data.admins = clone(defaultData.admins);
  data.admins = data.admins.map((item) =>
    item.email === "admin@quiz.vn" ? { ...item, password: "Admin@123" } : item,
  );
  data.teachers = Array.isArray(data.teachers)
    ? data.teachers.map((item) => ({
        ...item,
        email: String(item.email || "")
          .trim()
          .toLowerCase(),
        role: "teacher",
      }))
    : [];
  data.subjects = cleanList(
    data.subjects?.length ? data.subjects : defaultData.subjects,
  );
  data.classes = cleanList(
    data.classes?.length ? data.classes : defaultData.classes,
  );
  data.quizzes = Array.isArray(data.quizzes)
    ? data.quizzes.map(normalizeQuiz).filter(Boolean)
    : [];
  data.submissions = Array.isArray(data.submissions)
    ? data.submissions.filter(Boolean)
    : [];
  data.supports = Array.isArray(data.supports)
    ? data.supports.filter(Boolean)
    : [];
  data.studentProfiles = Array.isArray(data.studentProfiles)
    ? data.studentProfiles.filter(Boolean)
    : [];
  return data;
}

function normalizeQuiz(quiz) {
  if (!quiz?.id) return null;
  return {
    id: quiz.id,
    teacherId: quiz.teacherId || "",
    teacherName: quiz.teacherName || "",
    title: quiz.title || "Chưa xác định quiz",
    subject: quiz.subject || "Chưa xác định môn học",
    className: quiz.className || "Chưa xác định lớp",
    visibility:
      quiz.visibility === "public_code" || quiz.visibility === "public"
        ? "public"
        : quiz.visibility === "private"
          ? "private"
          : "public",
    status: quiz.status || "published",
    createdAt: quiz.createdAt || formatNow(),
    questions: Array.isArray(quiz.questions)
      ? quiz.questions.map(normalizeQuestion).filter(Boolean)
      : [],
  };
}

function normalizeQuestion(question) {
  if (!question?.id) return null;
  return {
    id: question.id,
    type: question.type || "single",
    prompt: question.prompt || "Câu hỏi chưa có nội dung",
    options: Array.isArray(question.options)
      ? question.options.filter((option) => option?.key && option?.text)
      : [],
    correctKeys: Array.isArray(question.correctKeys)
      ? [...new Set(question.correctKeys.map(String))]
      : [],
  };
}

function addListenerIfExists(id, event, listener) {
  const node = document.getElementById(id);
  if (node) node.addEventListener(event, listener);
}

function bindEvents() {
  document.querySelectorAll("[data-view]").forEach((node) =>
    node.addEventListener("click", (event) => {
      event.preventDefault();
      handleViewClick(node.dataset.view);
    }),
  );
  if (el.navbarAuthBtn)
    el.navbarAuthBtn.addEventListener("click", handleNavbarAuth);
  if (el.startBtn) el.startBtn.addEventListener("click", openHomePopup);
  if (el.exitBtn) el.exitBtn.addEventListener("click", closeHomePopup);
  if (el.continueBtn)
    el.continueBtn.addEventListener("click", () => {
      closeHomePopup();
      showView("search");
    });
  addListenerIfExists("show-sign-up", "click", (event) => {
    event.preventDefault();
    if (el.authWrapper) el.authWrapper.classList.add("active");
  });
  addListenerIfExists("show-sign-in", "click", (event) => {
    event.preventDefault();
    if (el.authWrapper) el.authWrapper.classList.remove("active");
  });

  addListenerIfExists("login-form", "submit", handleLogin);
  addListenerIfExists("register-form", "submit", handleRegister);
  addListenerIfExists("student-filter-form", "submit", handleStudentFilter);
  addListenerIfExists("student-access-form", "submit", handleStudentAccess);
  addListenerIfExists("teacher-support-form", "submit", submitTeacherSupport);
  addListenerIfExists("quiz-settings-form", "submit", saveDraftSettings);
  addListenerIfExists(
    "create-new-question-btn",
    "click",
    createNewQuestionForm,
  );
  addListenerIfExists("publish-quiz-btn", "click", () => saveQuiz("published"));
  addListenerIfExists("switch-bulk-to-manual-btn", "click", switchBulkToManual);
  addListenerIfExists("question-input-mode", "change", syncQuestionInputModeUI);
  addListenerIfExists("bulk-question-input", "input", handleBulkInputHint);
  addListenerIfExists("admin-subject-form", "submit", addSubject);
  addListenerIfExists("admin-class-form", "submit", addClass);
  if (el.teacherQuizSummaryList)
    el.teacherQuizSummaryList.addEventListener(
      "click",
      handleTeacherResultsClick,
    );
  if (el.teacherLibraryList)
    el.teacherLibraryList.addEventListener("click", handleTeacherLibraryClick);
  if (el.adminTeachersList)
    el.adminTeachersList.addEventListener("click", handleAdminTeacherClick);
  if (el.adminQuizzesList)
    el.adminQuizzesList.addEventListener("click", handleAdminQuizClick);
  if (el.adminSupportList)
    el.adminSupportList.addEventListener("click", handleAdminSupportClick);
  if (el.adminSubjectList)
    el.adminSubjectList.addEventListener("click", handleAdminMetaClick);
  if (el.adminClassList)
    el.adminClassList.addEventListener("click", handleAdminMetaClick);

  document.addEventListener("change", handleOptionInteraction);
  document.addEventListener("input", handleBulkInputHint);
  if (el.goHomeBtn) el.goHomeBtn.addEventListener("click", leaveQuizToHome);
  if (el.closeStudentModal)
    el.closeStudentModal.addEventListener("click", closeStudentQuizModal);
  if (el.studentQuizModal)
    el.studentQuizModal.addEventListener("click", (event) => {
      if (event.target === el.studentQuizModal) closeStudentQuizModal();
    });
}

function renderAll() {
  renderHomeFilters();
  renderHomeQuizzes();
  renderHistory();
  renderSearchFilters();
  renderSearchQuizzes(getVisibleQuizzes());
  renderTeacherArea();
  renderAdminArea();
  updateNavbarAuthButton();
  updateStorageStatus();
  updateHomeButtonVisibility();
  updateHistoryButtonVisibility();
}

function updateHomeButtonVisibility() {
  const homeLink = document.getElementById("home-nav-link");
  if (!homeLink) return;
  if (state.currentUser) {
    homeLink.style.display = "none";
  } else {
    homeLink.style.display = "";
  }
}

function updateHistoryButtonVisibility() {
  const historyLink = document.getElementById("history-nav-link");
  if (!historyLink) return;
  if (state.currentUser) {
    historyLink.style.display = "none";
  } else {
    historyLink.style.display = "";
  }
}

function handleViewClick(view) {
  if (view.startsWith("teacher-") && !isTeacher()) {
    showToast("Bạn cần đăng nhập giáo viên");
    showView("auth");
    return;
  }
  if (view.startsWith("admin-") && !isAdmin()) {
    showToast("Bạn cần đăng nhập quản trị viên");
    showView("auth");
    return;
  }
  showView(view);
}

function showView(name) {
  console.log("showView called with:", name);
  const safeView = getSafeView(name);
  console.log("safeView:", safeView);
  state.currentView = safeView;
  document
    .querySelectorAll(".page-view")
    .forEach((view) =>
      view.classList.toggle("active", view.id === `view-${safeView}`),
    );
  document
    .querySelectorAll(".navbar a")
    .forEach((link) =>
      link.classList.toggle(
        "active",
        ["home", "activity", "search"].includes(safeView) &&
          link.dataset.view === safeView,
      ),
    );
  document
    .querySelectorAll(".subnav [data-view]")
    .forEach((button) =>
      button.classList.toggle("active", button.dataset.view === safeView),
    );
  if (safeView === "teacher-questions") {
    console.log("Rendering teacher-questions");
    syncQuestionInputModeUI();
    // Auto-create first form if in manual mode and no forms exist
    const container = document.getElementById("questions-container");
    const mode = document.getElementById("question-input-mode")?.value;
    if (mode === "manual" && container && container.children.length === 0) {
      createNewQuestionForm();
    }
  }
}

function getSafeView(name) {
  if (name.startsWith("teacher-") && !isTeacher()) return "auth";
  if (name.startsWith("admin-") && !isAdmin()) return "auth";
  return name;
}

function handleNavbarAuth() {
  if (state.currentUser) {
    logoutCurrentUser();
    return;
  }
  showView("auth");
}

function openHomePopup() {
  if (!el.homePopup) return;
  el.homePopup.classList.add("active");
  if (el.main) el.main.classList.add("blurred");
}

function closeHomePopup() {
  if (!el.homePopup) return;
  el.homePopup.classList.remove("active");
  if (el.main) el.main.classList.remove("blurred");
}

function updateNavbarAuthButton() {
  const isTeacher = state.currentUser && state.currentUser.role === "teacher";
  const isAdmin = state.currentUser && state.currentUser.role === "admin";

  if (el.navbarAuthBtn)
    el.navbarAuthBtn.textContent = state.currentUser
      ? "Đăng xuất"
      : "Đăng nhập";

  if (el.quizNavLink)
    el.quizNavLink.classList.toggle("hidden", isTeacher || isAdmin);
  if (el.teacherAreaLink)
    el.teacherAreaLink.classList.toggle("hidden", !isTeacher);
  if (el.adminAreaLink) el.adminAreaLink.classList.toggle("hidden", !isAdmin);
  if (el.historyNavLink)
    el.historyNavLink.classList.toggle("hidden", isTeacher || isAdmin);
}

function updateStorageStatus() {
  const status = state.storageStatus;
  const reason = state.fallbackReason || "Không rõ";
  if (status === "ready") {
    console.log("Storage mode: Supabase");
  } else if (status === "local") {
    console.log(`Storage mode: LocalStorage (Supabase fallback: ${reason})`);
  } else {
    console.log("Storage mode: kiểm tra kết nối...");
  }
  if (!el.storageStatus) return;
  el.storageStatus.classList.remove("ready", "warning", "error");
  if (status === "ready") {
    el.storageStatus.textContent = "✓";
    el.storageStatus.classList.add("ready");
    el.storageStatus.title = "Dữ liệu được lưu";
  } else if (status === "local") {
    el.storageStatus.textContent = "⚠ LocalStorage";
    el.storageStatus.classList.add("warning");
    el.storageStatus.title = `LocalStorage: ${reason}`;
  } else {
    el.storageStatus.textContent = "Kiểm tra kết nối...";
    el.storageStatus.title = "Kiểm tra kết nối...";
  }
}
function renderHomeFilters() {
  if (!el.homeSubjectButtons || !el.homeClassButtons) return;
  renderChipButtons(
    el.homeSubjectButtons,
    state.data.subjects,
    state.selectedHomeSubject,
    (value) => {
      state.selectedHomeSubject =
        state.selectedHomeSubject === value ? "" : value;
      renderHomeFilters();
      renderHomeQuizzes();
    },
  );
  renderChipButtons(
    el.homeClassButtons,
    state.data.classes,
    state.selectedHomeClass,
    (value) => {
      state.selectedHomeClass = state.selectedHomeClass === value ? "" : value;
      renderHomeFilters();
      renderHomeQuizzes();
    },
  );
}

function renderChipButtons(container, values, activeValue, onClick) {
  if (!container) return;
  container.innerHTML = values
    .map(
      (value) =>
        `<button type="button" class="chip-btn ${activeValue === value ? "active" : ""}" data-chip-value="${escapeHtml(value)}">${escapeHtml(value)}</button>`,
    )
    .join("");
  container
    .querySelectorAll("[data-chip-value]")
    .forEach((button) =>
      button.addEventListener("click", () => onClick(button.dataset.chipValue)),
    );
}

function renderHomeQuizzes() {
  if (!el.homeQuizList) return; // Element không tồn tại
  const quizzes = getVisibleQuizzes().filter(
    (quiz) =>
      (!state.selectedHomeSubject ||
        quiz.subject === state.selectedHomeSubject) &&
      (!state.selectedHomeClass || quiz.className === state.selectedHomeClass),
  );
  if (!quizzes.length) {
    el.homeQuizList.textContent = "Chưa có quiz phù hợp";
    return;
  }
  el.homeQuizList.innerHTML = quizzes
    .slice(0, 8)
    .map(
      (quiz) =>
        `<div class="result-item"><strong>${escapeHtml(quiz.title)}</strong><div>Môn học: ${escapeHtml(quiz.subject)}</div><div>Lớp: ${escapeHtml(quiz.className)}</div><div>Giáo viên: ${escapeHtml(quiz.teacherName || "Chưa rõ")}</div><div>Loại: ${escapeHtml(labelQuizVisibility(quiz.visibility))}</div><div class="result-actions"><button type="button" class="result-btn" data-start-home-quiz="${quiz.id}">Làm quiz</button></div></div>`,
    )
    .join("");
  el.homeQuizList
    .querySelectorAll("[data-start-home-quiz]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        openStudentQuizModal(button.dataset.startHomeQuiz),
      ),
    );
}

function renderHistory() {
  const submissions = state.data.submissions || [];
  if (!submissions.length) {
    el.historyList.textContent = "Chưa có lịch sử nào";
    return;
  }
  el.historyList.innerHTML = submissions
    .slice(0, 20)
    .map(
      (item) =>
        `<div class="result-item"><strong>${escapeHtml(item.studentLastName)} ${escapeHtml(item.studentFirstName)}</strong><div>Lớp: ${escapeHtml(item.className)}</div><div>Môn: ${escapeHtml(item.subject)}</div></div>`,
    )
    .join("");
}

function addToLocalHistory(quizTitle, prompt, selectedText, correctText) {
  try {
    const localHistory = JSON.parse(
      localStorage.getItem("quiz_history") || "[]",
    );
    localHistory.unshift({
      quizTitle,
      prompt,
      selectedText,
      correctText,
      createdAt: formatNow(),
    });
    if (localHistory.length > 100) localHistory.pop();
    localStorage.setItem("quiz_history", JSON.stringify(localHistory));
  } catch (e) {
    console.warn("Cannot save local history:", e);
  }
}

function renderSearchFilters() {
  const subjectSelect = document.getElementById("student-subject-filter");
  const classSelect = document.getElementById("student-class-filter");
  const quizSubjectSelect = document.getElementById("quiz-subject");
  const quizClassSelect = document.getElementById("quiz-class");

  if (subjectSelect)
    fillSelect(subjectSelect, "Chọn môn học", state.data.subjects);
  if (classSelect) fillSelect(classSelect, "Chọn lớp", state.data.classes);
  if (quizSubjectSelect)
    fillSelect(quizSubjectSelect, "Chọn môn học", state.data.subjects);
  if (quizClassSelect)
    fillSelect(quizClassSelect, "Chọn lớp", state.data.classes);
}

function fillSelect(select, placeholder, values) {
  const currentValue = select.value;
  select.innerHTML = `<option value="">${placeholder}</option>${values.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join("")}`;
  if (values.includes(currentValue)) select.value = currentValue;
}

function handleStudentFilter(event) {
  event.preventDefault();
  const subject = document.getElementById("student-subject-filter").value;
  const className = document.getElementById("student-class-filter").value;
  renderSearchQuizzes(
    getVisibleQuizzes().filter(
      (quiz) =>
        (!subject || quiz.subject === subject) &&
        (!className || quiz.className === className),
    ),
  );
}

function renderSearchQuizzes(quizzes) {
  if (!quizzes.length) {
    el.studentQuizList.textContent = "Chưa có quiz phù hợp";
    return;
  }
  el.studentQuizList.innerHTML = quizzes
    .map(
      (quiz) =>
        `<div class="result-item ${state.selectedStudentQuizId === quiz.id ? "selected-card" : ""}"><strong>${escapeHtml(quiz.title)}</strong><div>Môn học: ${escapeHtml(quiz.subject)}</div><div>Lớp: ${escapeHtml(quiz.className)}</div><div>Số câu hỏi: ${quiz.questions.length}</div><div>Loại: ${escapeHtml(labelQuizVisibility(quiz.visibility))}</div><div>Giáo viên: ${escapeHtml(quiz.teacherName || "Chưa xác định")}</div><div class="result-actions"><button type="button" class="result-btn" data-open-student-quiz="${quiz.id}">Làm quiz</button></div></div>`,
    )
    .join("");
  el.studentQuizList
    .querySelectorAll("[data-open-student-quiz]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        openStudentQuizModal(button.dataset.openStudentQuiz),
      ),
    );
}

function openStudentQuizModal(quizId) {
  const quiz = findQuiz(quizId);
  if (!quiz) return showToast("Quiz không tồn tại");
  state.selectedStudentQuizId = quizId;

  if (el.studentQuizModal) {
    if (el.studentModalTitle)
      el.studentModalTitle.textContent = `Làm quiz: ${quiz.title}`;
    if (el.studentModalSubtitle)
      el.studentModalSubtitle.textContent = `${quiz.subject} - ${quiz.className}`;
    const quizCodeGroup = document.getElementById("student-quiz-code-group");
    const note = document.getElementById("student-modal-note");
    if (quizCodeGroup) quizCodeGroup.classList.add("hidden");
    if (note) {
      if (quiz.visibility === "private") {
        note.textContent = "Quiz này là riêng tư";
        note.classList.remove("hidden");
      } else {
        note.classList.add("hidden");
      }
    }
    if (isStudent()) {
      document.getElementById("student-first-name").value =
        state.currentUser.firstName || "";
      document.getElementById("student-last-name").value =
        state.currentUser.lastName || "";
    }
    el.studentQuizModal.classList.remove("hidden");
    if (el.main) el.main.classList.add("blurred");
    return;
  }

  const firstName = (prompt("Nhập tên học sinh:", "") || "").trim();
  const lastName = (prompt("Nhập họ học sinh:", "") || "").trim();
  const className = (prompt("Nhập lớp của học sinh:", "") || "").trim();
  if (!firstName || !lastName || !className)
    return showToast("Nhập đầy đủ họ tên và lớp để làm quiz");

  state.currentAttempt = {
    quizId: quiz.id,
    studentUserId: "",
    studentFirstName: firstName,
    studentLastName: lastName,
    className,
    profileId: getProfileId(firstName, lastName, className),
    currentIndex: 0,
    answers: {},
    review: [],
    score: 0,
    shuffledQuestions: shuffleArray([...quiz.questions]),
    wrongAttempts: {},
    firstWrongAnswers: {},
    cheating: false,
  };

  startQuiz(quiz);
}

function closeStudentQuizModal() {
  if (!el.studentQuizModal) return;
  el.studentQuizModal.classList.add("hidden");
  if (el.main) el.main.classList.remove("blurred");
}

function handleRegister(event) {
  event.preventDefault();
  try {
    const email =
      document.getElementById("register-email")?.value?.trim()?.toLowerCase() ||
      "";
    const password =
      document.getElementById("register-password")?.value?.trim() || "";
    const lastName =
      document.getElementById("register-last-name")?.value?.trim() || "";
    const firstName =
      document.getElementById("register-first-name")?.value?.trim() || "";

    if (!email || !password || !lastName || !firstName) {
      showToast("Nhập đầy đủ thông tin đăng ký");
      return;
    }
    if (findUserByEmail(email)) {
      showToast("Email đã tồn tại");
      return;
    }

    const teacher = {
      id: createId("teacher"),
      email,
      password,
      lastName,
      firstName,
      role: "teacher",
    };
    state.data.teachers.unshift(teacher);
    state.currentUser = teacher;
    saveData();
    event.target.reset();
    el.authWrapper.classList.remove("active");
    renderAll();
    showView("teacher-settings");
    showToast("Đăng ký giáo viên thành công. Bạn đã được đăng nhập :)");
  } catch (err) {
    console.error("Lỗi đăng ký:", err);
    showToast("Lỗi đăng ký");
  }
}

function handleLogin(event) {
  event.preventDefault();
  try {
    const email =
      document.getElementById("login-email")?.value?.trim()?.toLowerCase() ||
      "";
    const password =
      document.getElementById("login-password")?.value?.trim() || "";

    if (!email || !password) {
      showToast("Nhập email và mật khẩu");
      return;
    }

    let user = state.data.teachers.find(
      (item) => item.email === email && item.password === password,
    );

    if (!user) {
      user = state.data.admins.find(
        (item) => item.email === email && item.password === password,
      );
    }

    if (!user) {
      console.warn("Không tìm thấy user:", email);
      showToast("Email hoặc mật khẩu không đúng");
      return;
    }

    state.currentUser = user;
    event.target.reset();
    el.authWrapper.classList.remove("active");

    if (user.role === "admin") {
      const existingQuiz = state.data.quizzes.find((q) => q.id === "tin6-quiz");
      if (!existingQuiz) {
        state.data.quizzes.push({
          id: "tin6-quiz",
          title: "Tin học 6",
          subject: "Tin học",
          className: "Lớp 6",
          visibility: "public",
          teacherId: user.id,
          questions: questions,
          createdAt: new Date().toISOString(),
        });
      }
    }

    renderAll();

    if (user.role === "teacher") showView("teacher-settings");
    else if (user.role === "admin") showView("admin-teachers");
    else showView("search");

    showToast("Đăng nhập thành công");
  } catch (err) {
    console.error("Lỗi đăng nhập:", err);
    showToast("Lỗi đăng nhập");
  }
}

function logoutCurrentUser() {
  state.currentUser = null;
  state.selectedTeacherResultsQuizId = "";
  closeStudentQuizModal();
  renderAll();
  showView("home");
  showToast("Đăng xuất thành công");
}

function saveDraftSettings(event) {
  event.preventDefault();
  console.log("saveDraftSettings called");
  if (!isTeacher()) return showToast("Bạn cần đăng nhập giáo viên để tạo quiz");
  const title = document.getElementById("quiz-title").value.trim();
  const subject = document.getElementById("quiz-subject").value;
  const className = document.getElementById("quiz-class").value;
  console.log("Title:", title, "Subject:", subject, "Class:", className);
  if (!title || !subject || !className)
    return showToast("Nhập tên bài quiz, môn học và lớp");
  if (!state.draftQuiz) {
    state.draftQuiz = {
      settings: {},
      questions: [],
      bulkParsedQuestions: [],
      currentBulkIndex: null,
      editId: null,
      editQuestionId: null,
    };
  }
  state.draftQuiz.settings = {
    title,
    subject,
    className,
    visibility: "public",
  };
  console.log("Settings saved, showing teacher-questions");
  showView("teacher-questions");
}

function syncQuestionInputModeUI() {
  const modeSelect = document.getElementById("question-input-mode");
  if (!modeSelect) {
    console.log("question-input-mode not found");
    return;
  }
  const mode = modeSelect.value;
  console.log("syncQuestionInputModeUI called, mode:", mode);
  const manualFields = document.getElementById("manual-question-fields");
  const bulkFields = document.getElementById("bulk-question-fields");
  if (manualFields) manualFields.classList.toggle("hidden", mode !== "manual");
  if (bulkFields) bulkFields.classList.toggle("hidden", mode !== "bulk");
}

function syncQuizVisibilityUI() {}

function parseBulkQuestions(input) {
  const lines = input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length % 5 !== 0) return [];
  const parsed = [];
  for (let index = 0; index < lines.length; index += 5) {
    const prompt = lines[index];
    const options = [
      { key: "A", text: lines[index + 1] },
      { key: "B", text: lines[index + 2] },
      { key: "C", text: lines[index + 3] },
      { key: "D", text: lines[index + 4] },
    ];
    if (!prompt || options.some((option) => !option.text)) continue;
    parsed.push({
      id: createId("question"),
      type: "single",
      prompt,
      options,
      correctKeys: [],
    });
  }
  return parsed;
}

function renderBulkPreview() {}

function handleBulkCorrectAnswerChange(event) {}

function handleBulkInputHint(event) {
  const textarea = event.target;
  const lines = textarea.value.split("\n");
  const cursorPos = textarea.selectionStart;
  const textBeforeCursor = textarea.value.substring(0, cursorPos);
  const lineIndex = textBeforeCursor.split("\n").length - 1;
  const hintEl = document.getElementById("bulk-input-hint");
  if (!hintEl) return;
  const questionNum = Math.floor(lineIndex / 5) + 1;
  const lineInQuestion = lineIndex % 5;
  let hint = "";
  if (lineInQuestion === 0) {
    hint = `Nhập câu hỏi - câu ${questionNum}`;
  } else if (lineInQuestion === 1) {
    hint = `Nhập đáp án A - câu ${questionNum}`;
  } else if (lineInQuestion === 2) {
    hint = `Nhập đáp án B - câu ${questionNum}`;
  } else if (lineInQuestion === 3) {
    hint = `Nhập đáp án C - câu ${questionNum}`;
  } else if (lineInQuestion === 4) {
    hint = `Nhập đáp án D - câu ${questionNum}`;
  }
  hintEl.textContent = hint;
}

function createNewQuestionForm() {
  const container = document.getElementById("questions-container");
  if (!container) return;

  const savedCount = state.draftQuiz?.questions?.length || 0;
  const existingForms = container.querySelectorAll(
    ".question-form-panel",
  ).length;
  const questionNumber = savedCount + existingForms + 1;
  const formId = `question-form-${createId("form")}`;

  const formHTML = `
    <div class="question-form-panel" data-form-id="${formId}">
      <div class="question-form-header">
        <h4>Câu ${questionNumber}</h4>
        <button type="button" class="question-form-delete" data-delete-form="${formId}">×</button>
      </div>
      <form class="question-form" data-form-id="${formId}">
        <textarea class="question-prompt" rows="3" placeholder="Nhập câu hỏi" required></textarea>
        <select class="question-type">
          <option value="single">Trắc nghiệm 1 đáp án</option>
          <option value="truefalse">Đúng/Sai</option>
        </select>
        <div class="single-options">
          <input type="text" class="option-a" placeholder="Đáp án A" required />
          <input type="text" class="option-b" placeholder="Đáp án B" required />
          <input type="text" class="option-c" placeholder="Đáp án C" required />
          <input type="text" class="option-d" placeholder="Đáp án D" required />
        </div>
        <div class="tf-options hidden">
          <!-- True/False options are fixed -->
        </div>
        <div class="single-answer-box">
          <label>Chọn đáp án đúng</label>
          <div class="radio-grid">
            <label><input type="radio" class="correct-answer" value="A" name="correct-${formId}" /> A</label>
            <label><input type="radio" class="correct-answer" value="B" name="correct-${formId}" /> B</label>
            <label><input type="radio" class="correct-answer" value="C" name="correct-${formId}" /> C</label>
            <label><input type="radio" class="correct-answer" value="D" name="correct-${formId}" /> D</label>
          </div>
        </div>
        <div class="tf-answer-box hidden">
          <label>Chọn đáp án đúng</label>
          <div class="radio-grid">
            <label><input type="radio" class="correct-answer" value="A" name="correct-${formId}" /> Đúng</label>
            <label><input type="radio" class="correct-answer" value="B" name="correct-${formId}" /> Sai</label>
          </div>
        </div>
      </form>
    </div>
  `;

  container.insertAdjacentHTML("beforeend", formHTML);

  const newFormPanel = container.querySelector(`[data-form-id="${formId}"]`);
  if (newFormPanel) {
    const form = newFormPanel.querySelector(".question-form");
    const deleteBtn = newFormPanel.querySelector(".question-form-delete");
    const typeSelect = newFormPanel.querySelector(".question-type");

    form.addEventListener("submit", (e) => handleQuestionFormSubmit(e, formId));
    deleteBtn.addEventListener("click", () => deleteQuestionForm(formId));
    typeSelect.addEventListener("change", (e) =>
      handleQuestionTypeChange(e, formId),
    );
  }
}

function handleQuestionTypeChange(event, formId) {
  const panel = document.querySelector(`[data-form-id="${formId}"]`);
  if (!panel) return;

  const type = event.target.value;
  const singleOptions = panel.querySelector(".single-options");
  const tfOptions = panel.querySelector(".tf-options");
  const singleBox = panel.querySelector(".single-answer-box");
  const tfBox = panel.querySelector(".tf-answer-box");

  if (type === "single") {
    singleOptions?.classList.remove("hidden");
    tfOptions?.classList.add("hidden");
    singleBox?.classList.remove("hidden");
    tfBox?.classList.add("hidden");
  } else if (type === "truefalse") {
    singleOptions?.classList.add("hidden");
    tfOptions?.classList.remove("hidden");
    singleBox?.classList.add("hidden");
    tfBox?.classList.remove("hidden");
  }

  panel.querySelectorAll(".correct-answer").forEach((input) => {
    input.checked = false;
  });
}

function handleQuestionFormSubmit(event, formId) {
  event.preventDefault();

  const panel = document.querySelector(`[data-form-id="${formId}"]`);
  if (!panel) return;

  const prompt = panel.querySelector(".question-prompt").value.trim();
  const optionA = panel.querySelector(".option-a").value.trim();
  const optionB = panel.querySelector(".option-b").value.trim();
  const optionC = panel.querySelector(".option-c").value.trim();
  const optionD = panel.querySelector(".option-d").value.trim();
  const type = panel.querySelector(".question-type").value;

  const correctKeys = [];
  let options = [];

  if (type === "single") {
    if (!prompt || !optionA || !optionB || !optionC || !optionD) {
      return showToast("Hãy điền đầy đủ thông tin câu hỏi");
    }

    const selected = panel.querySelector(
      ".single-answer-box .correct-answer:checked",
    );
    if (!selected) return showToast("Chọn đáp án đúng");
    correctKeys.push(selected.value);
    options = [
      { key: "A", text: optionA },
      { key: "B", text: optionB },
      { key: "C", text: optionC },
      { key: "D", text: optionD },
    ];
  } else if (type === "truefalse") {
    if (!prompt) return showToast("Hãy điền đầy đủ thông tin câu hỏi");
    const selected = panel.querySelector(
      ".tf-answer-box .correct-answer:checked",
    );
    if (!selected) return showToast("Chọn đáp án đúng");
    correctKeys.push(selected.value);
    options = [
      { key: "A", text: "Đúng" },
      { key: "B", text: "Sai" },
    ];
  }

  const question = {
    id: createId("question"),
    type,
    prompt,
    options,
    correctKeys,
  };

  if (!state.draftQuiz) {
    state.draftQuiz = {
      settings: {},
      questions: [],
      bulkParsedQuestions: [],
      currentBulkIndex: null,
    };
  }

  state.draftQuiz.questions.push(question);

  panel.remove();

  if (
    state.draftQuiz.bulkParsedQuestions &&
    state.draftQuiz.currentBulkIndex !== null
  ) {
    state.draftQuiz.currentBulkIndex += 1;
    if (
      state.draftQuiz.currentBulkIndex <
      state.draftQuiz.bulkParsedQuestions.length
    ) {
      createNewQuestionForm();
      loadBulkQuestionToQuestionForm();
    } else {
      state.draftQuiz.bulkParsedQuestions = [];
      state.draftQuiz.currentBulkIndex = null;
      showToast("Đã thêm xong tất cả câu hỏi");
    }
  }
}

function deleteQuestionForm(formId) {
  const panel = document.querySelector(`[data-form-id="${formId}"]`);
  if (panel) {
    panel.remove();
    showToast("Đã xóa câu hỏi");
  }
}

function loadBulkQuestionToQuestionForm() {
  const index = state.draftQuiz.currentBulkIndex;
  if (
    index === null ||
    !state.draftQuiz.bulkParsedQuestions ||
    index >= state.draftQuiz.bulkParsedQuestions.length
  ) {
    return;
  }

  const question = state.draftQuiz.bulkParsedQuestions[index];
  const lastPanel = document.querySelector(".question-form-panel:last-child");

  if (lastPanel) {
    lastPanel.querySelector(".question-prompt").value = question.prompt;
    lastPanel.querySelector(".option-a").value =
      question.options[0]?.text || "";
    lastPanel.querySelector(".option-b").value =
      question.options[1]?.text || "";
    lastPanel.querySelector(".option-c").value =
      question.options[2]?.text || "";
    lastPanel.querySelector(".option-d").value =
      question.options[3]?.text || "";
    lastPanel.querySelector(".question-type").value = question.type || "single";

    const typeSelect = lastPanel.querySelector(".question-type");
    typeSelect.dispatchEvent(new Event("change"));
  }
}

function loadQuestionsIntoEditor(questions) {
  const container = document.getElementById("questions-container");
  if (!container) return;

  container.innerHTML = "";
  for (const question of questions) {
    createNewQuestionForm();
    const lastPanel = container.querySelector(
      ".question-form-panel:last-child",
    );
    if (!lastPanel) continue;

    lastPanel.querySelector(".question-prompt").value = question.prompt || "";
    const typeSelect = lastPanel.querySelector(".question-type");
    typeSelect.value = question.type || "single";
    typeSelect.dispatchEvent(new Event("change"));

    if (question.type === "truefalse") {
      const tfRadio = lastPanel.querySelector(
        `.tf-answer-box .correct-answer[value="${question.correctKeys[0] || "A"}"]`,
      );
      if (tfRadio) tfRadio.checked = true;
    } else {
      lastPanel.querySelector(".option-a").value =
        question.options[0]?.text || "";
      lastPanel.querySelector(".option-b").value =
        question.options[1]?.text || "";
      lastPanel.querySelector(".option-c").value =
        question.options[2]?.text || "";
      lastPanel.querySelector(".option-d").value =
        question.options[3]?.text || "";
      const singleRadio = lastPanel.querySelector(
        `.single-answer-box .correct-answer[value="${question.correctKeys[0] || "A"}"]`,
      );
      if (singleRadio) singleRadio.checked = true;
    }
  }
}

function updateQuestionSummary() {}

function loadBulkQuestionToManualForm() {
  const index = state.draftQuiz.currentBulkIndex;
  if (
    index === null ||
    !state.draftQuiz.bulkParsedQuestions ||
    index >= state.draftQuiz.bulkParsedQuestions.length
  ) {
    document.getElementById("question-form").reset();
    syncQuestionTypeUI();
    return;
  }
  const question = state.draftQuiz.bulkParsedQuestions[index];
  document.getElementById("question-prompt").value = question.prompt;
  document.getElementById("option-a").value = question.options[0].text;
  document.getElementById("option-b").value = question.options[1].text;
  document.getElementById("option-c").value = question.options[2].text;
  document.getElementById("option-d").value = question.options[3].text;
  document.getElementById("question-type").value = question.type;
  syncQuestionTypeUI();
}

function addBulkQuestions() {}

function collectQuestionsFromEditor() {
  const savedQuestions = state.draftQuiz?.questions || [];
  const collectedQuestions = [...savedQuestions];
  const panels = document.querySelectorAll(".question-form-panel");

  for (const panel of panels) {
    const prompt = panel.querySelector(".question-prompt").value.trim();
    const type = panel.querySelector(".question-type").value;
    const selectedSingle = panel.querySelector(
      ".single-answer-box .correct-answer:checked",
    );
    const selectedTf = panel.querySelector(
      ".tf-answer-box .correct-answer:checked",
    );
    const hasAnyInput = prompt || selectedSingle || selectedTf;

    if (!hasAnyInput) {
      continue;
    }

    const correctKeys = [];
    let options = [];
    if (type === "single") {
      const optionA = panel.querySelector(".option-a").value.trim();
      const optionB = panel.querySelector(".option-b").value.trim();
      const optionC = panel.querySelector(".option-c").value.trim();
      const optionD = panel.querySelector(".option-d").value.trim();
      if (!prompt || !optionA || !optionB || !optionC || !optionD) {
        return { error: "Hãy điền đầy đủ thông tin câu hỏi" };
      }
      if (!selectedSingle) return { error: "Chọn đáp án đúng" };
      correctKeys.push(selectedSingle.value);
      options = [
        { key: "A", text: optionA },
        { key: "B", text: optionB },
        { key: "C", text: optionC },
        { key: "D", text: optionD },
      ];
    } else {
      if (!prompt) return { error: "Hãy điền đầy đủ thông tin câu hỏi" };
      if (!selectedTf) return { error: "Chọn đáp án đúng" };
      correctKeys.push(selectedTf.value);
      options = [
        { key: "A", text: "Đúng" },
        { key: "B", text: "Sai" },
      ];
    }

    collectedQuestions.push({
      id: createId("question"),
      type,
      prompt,
      options,
      correctKeys,
    });
  }

  return { questions: collectedQuestions };
}

function saveQuiz(mode) {
  if (!isTeacher()) return showToast("Bạn cần đăng nhập giáo viên để tạo quiz");
  if (!state.draftQuiz || !state.draftQuiz.settings)
    return showToast("Quiz chưa có thông tin cài đặt");

  const collected = collectQuestionsFromEditor();
  if (collected.error) return showToast(collected.error);
  const questions = collected.questions;
  if (!questions.length)
    return showToast("Quiz cần ít nhất một câu hỏi hoàn chỉnh");

  const quiz = normalizeQuiz({
    id: state.draftQuiz.editId || createId("quiz"),
    teacherId: state.currentUser.id,
    teacherName: `${state.currentUser.lastName} ${state.currentUser.firstName}`,
    title: state.draftQuiz.settings.title,
    subject: state.draftQuiz.settings.subject,
    className: state.draftQuiz.settings.className,
    visibility: state.draftQuiz.settings.visibility,
    status: "published",
    questions,
    createdAt: formatNow(),
  });

  const index = state.data.quizzes.findIndex((item) => item.id === quiz.id);
  if (index >= 0) state.data.quizzes[index] = quiz;
  else state.data.quizzes.unshift(quiz);
  saveData();
  renderAll();
  showView("teacher-library");
  showToast("Đã xuất bản quiz :)");
}

function resetDraftForms() {
  state.draftQuiz = {
    settings: null,
    questions: [],
    bulkParsedQuestions: [],
    currentBulkIndex: null,
    editId: null,
    editQuestionId: null,
  };
  document.getElementById("quiz-settings-form").reset();
  document.getElementById("question-form").reset();
}

function renderTeacherArea() {
  if (!isTeacher()) {
    el.teacherGreeting.textContent = "";
    el.teacherLibraryList.textContent = "Chưa có quiz nào";
    el.teacherQuizSummaryList.textContent = "Chưa có quiz nào";
    el.teacherResultsList.textContent = "Chưa có học sinh nào nộp bài";
    el.supportLog.textContent = "Chưa có yêu cầu hỗ trợ nào";
    return;
  }
  el.teacherGreeting.textContent = `Xin chào ${state.currentUser.lastName} ${state.currentUser.firstName}`;
  const myQuizzes = state.data.quizzes.filter(
    (quiz) => quiz.teacherId === state.currentUser.id,
  );
  renderTeacherLibrary(myQuizzes);
  renderTeacherQuizSummary(myQuizzes);
  renderTeacherResults();
  renderTeacherSupportLog();
}

function renderTeacherLibrary(quizzes) {
  if (!quizzes.length) {
    el.teacherLibraryList.textContent = "Chưa có quiz nào";
    return;
  }
  el.teacherLibraryList.innerHTML = quizzes
    .map(
      (quiz) =>
        `<div class="result-item"><strong>${escapeHtml(quiz.title)}</strong><div>Môn học: ${escapeHtml(quiz.subject)}</div><div>Lớp: ${escapeHtml(quiz.className)}</div><div>Loại: ${escapeHtml(labelQuizVisibility(quiz.visibility))}</div><div>Số câu hỏi: ${quiz.questions.length}</div><div class="result-actions"><button type="button" class="result-btn" data-edit-quiz="${quiz.id}">Sửa</button><button type="button" class="result-btn" data-delete-quiz="${quiz.id}">Xóa</button></div></div>`,
    )
    .join("");
}

function handleTeacherLibraryClick(event) {
  const deleteButton = event.target.closest("[data-delete-quiz]");
  if (deleteButton) {
    const quizId = deleteButton.dataset.deleteQuiz;
    state.data.quizzes = state.data.quizzes.filter(
      (item) => item.id !== quizId,
    );
    state.data.submissions = state.data.submissions.filter(
      (item) => item.quizId !== quizId,
    );
    saveData();
    renderAll();
    return showToast("Đã xóa quiz");
  }
  const editButton = event.target.closest("[data-edit-quiz]");
  if (!editButton || !isTeacher()) return;
  const quiz = findQuiz(editButton.dataset.editQuiz);
  if (!quiz || quiz.teacherId !== state.currentUser.id) return;

  state.draftQuiz = {
    settings: {
      title: quiz.title,
      subject: quiz.subject,
      className: quiz.className,
      visibility: quiz.visibility,
    },
    questions: [],
    bulkParsedQuestions: [],
    currentBulkIndex: null,
    editId: quiz.id,
  };

  document.getElementById("quiz-title").value = quiz.title;
  document.getElementById("quiz-subject").value = quiz.subject;
  document.getElementById("quiz-class").value = quiz.className;

  loadQuestionsIntoEditor(quiz.questions || []);
  showView("teacher-questions");
  showToast("Đã mở quiz để chỉnh sửa");
}

function renderTeacherQuizSummary(quizzes) {
  if (!quizzes.length) {
    el.teacherQuizSummaryList.textContent = "Chưa có quiz nào";
    return;
  }
  el.teacherQuizSummaryList.innerHTML = quizzes
    .map((quiz) => {
      const submissions = state.data.submissions.filter(
        (item) => item.quizId === quiz.id,
      );
      const average = submissions.length
        ? `${Math.round(submissions.reduce((sum, item) => sum + Number(item.percent || 0), 0) / submissions.length)}%`
        : "Chưa có";
      return `<button type="button" class="chip-btn ${state.selectedTeacherResultsQuizId === quiz.id ? "active" : ""}" data-results-quiz="${quiz.id}">${escapeHtml(quiz.title)} (${submissions.length}) - TB ${average}</button>`;
    })
    .join("");
}

function handleTeacherResultsClick(event) {
  const button = event.target.closest("[data-results-quiz]");
  if (!button || !isTeacher()) return;
  state.selectedTeacherResultsQuizId =
    state.selectedTeacherResultsQuizId === button.dataset.resultsQuiz
      ? ""
      : button.dataset.resultsQuiz;
  renderTeacherArea();
}

function renderTeacherResults() {
  if (!isTeacher()) {
    el.teacherResultsList.textContent = "Chưa có học sinh nào nộp bài";
    return;
  }
  const submissions = state.selectedTeacherResultsQuizId
    ? state.data.submissions.filter(
        (item) => item.quizId === state.selectedTeacherResultsQuizId,
      )
    : state.data.submissions.filter(
        (item) => item.teacherId === state.currentUser.id,
      );
  if (!submissions.length) {
    el.teacherResultsList.textContent = "Chưa có học sinh nào nộp bài";
    return;
  }
  el.teacherResultsList.innerHTML = submissions
    .map((item) => {
      const wrong = Array.isArray(item.questionReview)
        ? item.questionReview.filter((review) => !review.isCorrect)
        : [];
      return `<div class="result-item"><strong>${escapeHtml(item.studentLastName)} ${escapeHtml(item.studentFirstName)}</strong><div>Quiz: ${escapeHtml(item.quizTitle)}</div><div>Lớp: ${escapeHtml(item.className)}</div><div>Điểm: ${escapeHtml(item.scoreText)} | Đúng ${item.score}/${item.total}</div><div>${escapeHtml(item.detail)}</div><div>Thời gian nộp: ${escapeHtml(item.createdAt)}</div><div>${wrong.length ? `Câu sai: ${escapeHtml(wrong.map((question) => question.prompt).join(" | "))}` : "Không có câu sai."}</div></div>`;
    })
    .join("");
}

function submitTeacherSupport(event) {
  event.preventDefault();
  if (!isTeacher())
    return showToast("Bạn cần đăng nhập là giáo viên để gửi yêu cầu hỗ trợ ạ");
  const subject = document
    .getElementById("teacher-support-subject")
    .value.trim();
  const message = document
    .getElementById("teacher-support-message")
    .value.trim();
  if (!subject || !message)
    return showToast("Vui lòng nhập chủ đề và nội dung yêu cầu hỗ trợ ạ");
  state.data.supports.unshift({
    id: createId("support"),
    requesterRole: "teacher",
    requesterId: state.currentUser.id,
    requesterName: `${state.currentUser.lastName} ${state.currentUser.firstName}`,
    subject,
    message,
    reply: "",
    createdAt: formatNow(),
  });
  saveData();
  event.target.reset();
  renderTeacherArea();
  renderAdminArea();
  showToast("Đã gửi yêu cầu hỗ trợ. Admin sẽ phản hồi sớm nhất có thể ạaa");
}

function renderTeacherSupportLog() {
  if (!isTeacher()) {
    el.supportLog.textContent = "Chưa có yêu cầu hỗ trợ nào";
    return;
  }
  const items = state.data.supports.filter(
    (item) =>
      item.requesterRole === "teacher" &&
      item.requesterId === state.currentUser.id,
  );
  if (!items.length) {
    el.supportLog.textContent = "Chưa có yêu cầu hỗ trợ nào";
    return;
  }
  el.supportLog.innerHTML = items
    .map(
      (item) =>
        `<div class="result-item"><strong>${escapeHtml(item.subject)}</strong><div>${escapeHtml(item.message)}</div><div>Gửi: ${escapeHtml(item.createdAt)}</div><div>${item.reply ? `<span class="status-reply">Trả lời: ${escapeHtml(item.reply)}</span>` : '<span class="status-wait">Đang chờ quản trị viên phản hồi</span>'}</div></div>`,
    )
    .join("");
}

function renderAdminArea() {
  if (!isAdmin()) {
    el.adminGreeting.textContent = "";
    el.adminTeachersList.textContent = "Chưa có giáo viên nào.";
    el.adminQuizzesList.textContent = "Chưa có quiz nào.";
    el.adminSupportList.textContent = "Chưa có yêu cầu hỗ trợ nào.";
    el.adminSubjectList.innerHTML = "";
    el.adminClassList.innerHTML = "";
    return;
  }
  el.adminGreeting.textContent = `Xin chào ${state.currentUser.lastName} ${state.currentUser.firstName}.`;
  renderAdminTeachers();
  renderAdminQuizzes();
  renderAdminSupports();
  renderAdminMeta();
}

function renderAdminTeachers() {
  if (!state.data.teachers.length) {
    el.adminTeachersList.textContent = "Chưa có giáo viên nào.";
    return;
  }
  el.adminTeachersList.innerHTML = state.data.teachers
    .map(
      (teacher) =>
        `<div class="result-item"><strong>${escapeHtml(teacher.lastName)} ${escapeHtml(teacher.firstName)}</strong><div>Email: ${escapeHtml(teacher.email)}</div><div class="result-actions"><button type="button" class="result-btn" data-delete-teacher="${teacher.id}">Xóa</button></div></div>`,
    )
    .join("");
}

function handleAdminTeacherClick(event) {
  const button = event.target.closest("[data-delete-teacher]");
  if (!button || !isAdmin()) return;
  const teacherId = button.dataset.deleteTeacher;
  state.data.teachers = state.data.teachers.filter(
    (item) => item.id !== teacherId,
  );
  state.data.quizzes = state.data.quizzes.filter(
    (item) => item.teacherId !== teacherId,
  );
  state.data.submissions = state.data.submissions.filter(
    (item) => item.teacherId !== teacherId,
  );
  state.data.supports = state.data.supports.filter(
    (item) => item.requesterId !== teacherId,
  );
  saveData();
  renderAll();
}

function renderAdminQuizzes() {
  if (!state.data.quizzes.length) {
    el.adminQuizzesList.textContent = "Chưa có quiz nào";
    return;
  }
  el.adminQuizzesList.innerHTML = state.data.quizzes
    .map(
      (quiz) =>
        `<div class="result-item"><strong>${escapeHtml(quiz.title)}</strong><div>Giáo viên: ${escapeHtml(quiz.teacherName || "Chưa xác định")}</div><div>Môn học: ${escapeHtml(quiz.subject)}</div><div>Lớp: ${escapeHtml(quiz.className)}</div><div>Loại: ${escapeHtml(labelQuizVisibility(quiz.visibility))}</div><div class="result-actions"><button type="button" class="result-btn" data-delete-admin-quiz="${quiz.id}">Xóa</button></div></div>`,
    )
    .join("");
}

function handleAdminQuizClick(event) {
  if (!isAdmin()) return;
  const toggleButton = event.target.closest("[data-toggle-quiz]");
  if (toggleButton) {
    const quiz = findQuiz(toggleButton.dataset.toggleQuiz);
    if (!quiz) return;
    if (quiz.status === "draft") quiz.status = "published";
    else quiz.status = "draft";
    saveData();
    renderAll();
    return showToast("Trạng thái quiz");
  }
  const deleteButton = event.target.closest("[data-delete-admin-quiz]");
  if (!deleteButton) return;
  const quizId = deleteButton.dataset.deleteAdminQuiz;
  state.data.quizzes = state.data.quizzes.filter((item) => item.id !== quizId);
  state.data.submissions = state.data.submissions.filter(
    (item) => item.quizId !== quizId,
  );
  saveData();
  renderAll();
  showToast("Đã xóa quiz.");
}

function renderAdminSupports() {
  if (!state.data.supports.length) {
    el.adminSupportList.textContent = "Chưa có yêu cầu hỗ trợ nào";
    return;
  }
  el.adminSupportList.innerHTML = state.data.supports
    .map(
      (item) =>
        `<div class="result-item"><strong>${escapeHtml(item.subject)}</strong><div>Người gửi: ${escapeHtml(item.requesterName)}</div><div>Vai trò: ${escapeHtml(item.requesterRole)}</div><div>${escapeHtml(item.message)}</div><div>Gửi lúc: ${escapeHtml(item.createdAt)}</div><div>${item.reply ? `<span class="status-reply">Trả lời: ${escapeHtml(item.reply)}</span>` : '<span class="status-wait">Chưa trả lời</span>'}</div><div class="result-actions"><button type="button" class="result-btn" data-reply-support="${item.id}">Trả lời</button><button type="button" class="result-btn" data-delete-support="${item.id}">Xóa</button></div></div>`,
    )
    .join("");
}

function handleAdminSupportClick(event) {
  if (!isAdmin()) return;
  const replyButton = event.target.closest("[data-reply-support]");
  if (replyButton) {
    const support = findSupport(replyButton.dataset.replySupport);
    if (!support) return;
    const reply = prompt("Nhập nội dung trả lời", support.reply || "");
    if (reply == null) return;
    support.reply = reply.trim();
    saveData();
    renderAll();
    return showToast("Đã trả lời yêu cầu hỗ trợ");
  }
  const deleteButton = event.target.closest("[data-delete-support]");
  if (!deleteButton) return;
  state.data.supports = state.data.supports.filter(
    (item) => item.id !== deleteButton.dataset.deleteSupport,
  );
  saveData();
  renderAll();
  showToast("Đã xóa yêu cầu hỗ trợ");
}

function renderAdminMeta() {
  el.adminSubjectList.innerHTML = state.data.subjects
    .map(
      (item) =>
        `<div class="admin-chip"><span>${escapeHtml(item)}</span><button type="button" class="chip-remove" data-remove-meta="subject" data-meta-value="${escapeHtml(item)}">Xóa</button></div>`,
    )
    .join("");
  el.adminClassList.innerHTML = state.data.classes
    .map(
      (item) =>
        `<div class="admin-chip"><span>${escapeHtml(item)}</span><button type="button" class="chip-remove" data-remove-meta="class" data-meta-value="${escapeHtml(item)}">Xóa</button></div>`,
    )
    .join("");
}

function addSubject(event) {
  event.preventDefault();
  if (!isAdmin()) return showToast("Bạn cần đăng nhập quản trị viên");
  const input = document.getElementById("admin-subject-input");
  const value = input.value.trim();
  if (!value) return;
  if (state.data.subjects.includes(value))
    return showToast("Môn học đã tồn tại");
  state.data.subjects.push(value);
  saveData();
  input.value = "";
  renderAll();
  showToast("Đã thêm môn học");
}

function addClass(event) {
  event.preventDefault();
  if (!isAdmin()) return showToast("Bạn cần đăng nhập quản trị viên");
  const input = document.getElementById("admin-class-input");
  const value = input.value.trim();
  if (!value) return;
  if (state.data.classes.includes(value)) return showToast("Lớp đã tồn tại");
  state.data.classes.push(value);
  saveData();
  input.value = "";
  renderAll();
  showToast("Đã thêm lớp");
}

function handleAdminMetaClick(event) {
  if (!isAdmin()) return;
  const button = event.target.closest("[data-remove-meta]");
  if (!button) return;
  const value = button.dataset.metaValue;
  if (button.dataset.removeMeta === "subject")
    state.data.subjects = state.data.subjects.filter((item) => item !== value);
  else state.data.classes = state.data.classes.filter((item) => item !== value);
  saveData();
  renderAll();
}

function handleStudentAccess(event) {
  event.preventDefault();
  if (!state.selectedStudentQuizId) return showToast("Chọn quiz trước.");
  const quiz = findQuiz(state.selectedStudentQuizId);
  if (!quiz) return showToast("Quiz không tồn tại");
  if (quiz.visibility === "private") return showToast("Quiz này là riêng tư");
  const lastNameEl = document.getElementById("student-last-name");
  const firstNameEl = document.getElementById("student-first-name");
  const classNameEl = document.getElementById("student-class");
  if (!lastNameEl || !firstNameEl || !classNameEl)
    return showToast("Form không khả dụng.");
  const lastName = lastNameEl.value.trim();
  const firstName = firstNameEl.value.trim();
  const className = classNameEl.value.trim();
  if (!lastName || !firstName || !className)
    return showToast("Nhập đầy đủ họ tên và lớp");
  console.log(
    `📝 Bắt đầu quiz "${quiz.title}" với ${quiz.questions.length} câu hỏi`,
  );
  state.currentAttempt = {
    quizId: quiz.id,
    studentUserId: "",
    studentFirstName: firstName,
    studentLastName: lastName,
    className,
    profileId: getProfileId(firstName, lastName, className),
    currentIndex: 0,
    answers: {},
    review: [],
    score: 0,
    shuffledQuestions: shuffleArray([...quiz.questions]),
    wrongAttempts: {},
    firstWrongAnswers: {},
  };
  console.log(`Có ${state.currentAttempt.shuffledQuestions.length} câu`);
  closeStudentQuizModal();
  startQuiz(quiz);
}

function startQuiz(quiz) {
  el.quizWebsiteTitle.textContent = quiz.title;
  el.quizSection.classList.add("active");
  el.resultBox.classList.remove("active");
  el.resultBox.classList.remove("cheating");
  if (el.quizActions) el.quizActions.style.display = "none";

  addAntiCheatListeners();

  setTimeout(() => {
    el.quizBox.classList.add("active");
    renderCurrentQuestion();
  }, 300);
}

function renderCurrentQuestion() {
  if (!state.currentAttempt) return;
  const quiz = findQuiz(state.currentAttempt.quizId);
  if (!quiz?.questions?.length) {
    closeQuizState();
    return showToast("Quiz chưa có câu hỏi nào");
  }
  const question =
    state.currentAttempt.shuffledQuestions[state.currentAttempt.currentIndex];
  if (!question) return showResultBox();

  // Ensure question text element exists
  const questionTextEl =
    el.questionText || document.querySelector(".question-text");
  if (questionTextEl) {
    questionTextEl.textContent = question.prompt || "Câu hỏi chưa xác định";
  } else {
    console.error("❌");
  }

  const questionTotalEl =
    el.questionTotal || document.querySelector(".question-total");
  if (questionTotalEl) {
    questionTotalEl.textContent = `${state.currentAttempt.currentIndex + 1} / ${quiz.questions.length}`;
  }

  const headerScoreEl =
    el.headerScore || document.querySelector(".header-score");
  if (headerScoreEl) {
    headerScoreEl.textContent = `Điểm: ${state.currentAttempt.score} / ${quiz.questions.length}`;
  }

  const inputType = "radio";
  const options = Array.isArray(question.options) ? question.options : [];
  if (!options.length) {
    if (el.optionList)
      el.optionList.innerHTML = `<div class="option">Không có đáp án</div>`;
    return;
  }

  const optionListEl = el.optionList || document.querySelector(".option-list");
  if (optionListEl) {
    optionListEl.innerHTML = options
      .map(
        (option) =>
          `<div class="option"><label><input type="${inputType}" name="quiz-answer" value="${escapeHtml(option.key)}" /><span>${escapeHtml(option.key)}. ${escapeHtml(option.text)}</span></label></div>`,
      )
      .join("");
  }
}

function handleOptionInteraction(event) {
  if (
    !state.currentAttempt ||
    !event.target.matches('input[name="quiz-answer"]')
  )
    return;
  const quiz = findQuiz(state.currentAttempt.quizId);
  if (!quiz) return;
  const question =
    state.currentAttempt.shuffledQuestions[state.currentAttempt.currentIndex];
  const selectedKeys = [
    ...document.querySelectorAll('input[name="quiz-answer"]:checked'),
  ]
    .map((input) => input.value)
    .sort();
  if (!selectedKeys.length) return;
  const correctKeys = [...question.correctKeys].sort();
  const isCorrect =
    JSON.stringify(selectedKeys) === JSON.stringify(correctKeys);
  if (!isCorrect) {
    if (!state.currentAttempt.firstWrongAnswers[question.id]) {
      state.currentAttempt.firstWrongAnswers[question.id] = selectedKeys;
    }
    state.currentAttempt.wrongAttempts[question.id] =
      (state.currentAttempt.wrongAttempts[question.id] || 0) + 1;
    highlightQuestionResult(correctKeys, selectedKeys);
    showToast("Đáp án sai! Chọn lại đáp án đúng.");
    setTimeout(() => {
      document
        .querySelectorAll('input[name="quiz-answer"]')
        .forEach((input) => {
          input.checked = false;
          input
            .closest(".option")
            .classList.remove("correct", "incorrect", "disabled");
        });
    }, 1000);
    return;
  }
  const hadWrong = !!state.currentAttempt.wrongAttempts[question.id];
  if (!hadWrong) {
    state.currentAttempt.score += 1;
  }
  state.currentAttempt.answers[question.id] = selectedKeys;
  const reviewKeys = hadWrong
    ? state.currentAttempt.firstWrongAnswers[question.id]
    : selectedKeys;
  state.currentAttempt.review.push(buildQuestionReview(question, reviewKeys));
  highlightQuestionResult(correctKeys, selectedKeys);
  setTimeout(() => {
    if (!state.currentAttempt) return;
    if (state.currentAttempt.currentIndex < quiz.questions.length - 1) {
      state.currentAttempt.currentIndex += 1;
      renderCurrentQuestion();
    } else {
      showResultBox();
    }
  }, 1000);
}

function handleQuizNext() {
  if (!state.currentAttempt) return;
  const quiz = findQuiz(state.currentAttempt.quizId);
  if (!quiz) return;
  const question = quiz.questions[state.currentAttempt.currentIndex];
  const selectedKeys = [
    ...document.querySelectorAll('input[name="quiz-answer"]:checked'),
  ]
    .map((input) => input.value)
    .sort();
  if (!selectedKeys.length) return showToast("Chọn đáp án trước khi tiếp tục");
  const correctKeys = [...question.correctKeys].sort();
  state.currentAttempt.answers[question.id] = selectedKeys;
  if (JSON.stringify(selectedKeys) === JSON.stringify(correctKeys))
    state.currentAttempt.score += 1;
  state.currentAttempt.review.push(buildQuestionReview(question, selectedKeys));
  highlightQuestionResult(correctKeys, selectedKeys);
  setTimeout(() => {
    if (!state.currentAttempt) return;
    if (state.currentAttempt.currentIndex < quiz.questions.length - 1) {
      state.currentAttempt.currentIndex += 1;
      renderCurrentQuestion();
    } else {
      showResultBox();
    }
  }, 220);
}

function buildQuestionReview(question, selectedKeys) {
  const correctKeys = [...question.correctKeys].sort();
  const selectedText = question.options
    .filter((option) => selectedKeys.includes(option.key))
    .map((option) => `${option.key}. ${option.text}`);
  const correctText = question.options
    .filter((option) => correctKeys.includes(option.key))
    .map((option) => `${option.key}. ${option.text}`);
  return {
    questionId: question.id,
    prompt: question.prompt,
    selectedKeys,
    correctKeys,
    selectedText: selectedText.length ? selectedText : ["Không chọn"],
    correctText: correctText.length ? correctText : ["Chưa có đáp án"],
    isCorrect:
      JSON.stringify([...selectedKeys].sort()) === JSON.stringify(correctKeys),
  };
}

function highlightQuestionResult(correctKeys, selectedKeys) {
  document.querySelectorAll('input[name="quiz-answer"]').forEach((input) => {
    const option = input.closest(".option");
    option.classList.add("disabled");
    if (correctKeys.includes(input.value)) option.classList.add("correct");
    else if (selectedKeys.includes(input.value))
      option.classList.add("incorrect");
  });
}
function showResultBox() {
  if (!state.currentAttempt) return;
  const quiz = findQuiz(state.currentAttempt.quizId);
  if (!quiz) return;

  if (state.currentAttempt.cheating) {
    removeAntiCheatListeners();
    el.quizBox.classList.remove("active");
    setTimeout(() => {
      el.resultBox.classList.add("active", "cheating");
      el.scoreText.textContent = "Bạn đã gian lận! Điểm của bạn 0/10!!";
      setProgress(0, "#e03b48");
      el.resultSummaryGrid.innerHTML = [
        { title: "Kết quả", value: "Gian lận" },
        { title: "Điểm", value: "0/10" },
      ]
        .map(
          (item) =>
            `<div class="summary-card"><strong>${escapeHtml(item.title)}</strong><div>${escapeHtml(item.value)}</div></div>`,
        )
        .join("");
      el.resultReviewList.innerHTML = "";
      el.resultRecommendations.innerHTML = "";
      if (el.quizActions) {
        el.quizActions.style.display = "flex";
        if (el.tryAgainBtn) el.tryAgainBtn.style.display = "none";
        if (el.goHomeBtn) el.goHomeBtn.style.display = "inline-flex";
      }
    }, 250);
    return;
  }

  const total = quiz.questions.length;
  const percent = total
    ? Math.round((state.currentAttempt.score / total) * 100)
    : 0;
  const scoreOverTen = total
    ? ((state.currentAttempt.score / total) * 10).toFixed(1)
    : "0.0";
  const review = state.currentAttempt.review.length
    ? state.currentAttempt.review
    : quiz.questions.map((question) =>
        buildQuestionReview(
          question,
          state.currentAttempt.answers[question.id] || [],
        ),
      );
  const wrong = review.filter((item) => !item.isCorrect);
  const profile = upsertStudentProfile(
    state.currentAttempt,
    quiz,
    percent,
    total,
  );
  const recommendations = getRecommendedQuizzes(
    profile,
    quiz.id,
    quiz.subject,
  ).slice(0, 4);
  const weakSubjects = getWeakSubjects(profile);
  el.quizBox.classList.remove("active");

  removeAntiCheatListeners();
  setTimeout(() => {
    if (el.resultBox) el.resultBox.classList.remove("cheating");
    el.resultBox.classList.add("active");
    if (el.quizActions) {
      el.quizActions.style.display = "flex";
      if (el.goHomeBtn) el.goHomeBtn.style.display = "inline-flex";
    }
    el.scoreText.textContent = `Điểm của bạn ${scoreOverTen}/10`;
    setProgress(percent, "#0a8f83");
    el.resultSummaryGrid.innerHTML = [
      { title: "Tổng điểm", value: `${scoreOverTen}/10` },
      {
        title: "Số câu đúng",
        value: `${state.currentAttempt.score}/${total}`,
      },
      { title: "Câu cần xem lại", value: String(wrong.length) },
    ]
      .map(
        (item) =>
          `<div class="summary-card"><strong>${escapeHtml(item.title)}</strong><div>${escapeHtml(item.value)}</div></div>`,
      )
      .join("");
    el.resultReviewList.innerHTML = wrong.length
      ? wrong
          .map((item, index) => {
            addToLocalHistory(
              quiz.title,
              item.prompt,
              item.selectedText.join(", "),
              item.correctText.join(", "),
            );
            return `<div class="review-card"><strong>Câu sai ${index + 1}: ${escapeHtml(item.prompt)}</strong><div>Bạn chọn: ${escapeHtml(item.selectedText.join(", "))}</div><div>Đáp án đúng: ${escapeHtml(item.correctText.join(", "))}</div></div>`;
          })
          .join("")
      : `<div class="review-card"><strong>Không có câu sai</strong><div>Omg! Bạn trả lời đúng hết luôn *-*</div></div>`;
    state.data.submissions.unshift({
      id: createId("submission"),
      quizId: quiz.id,
      quizTitle: quiz.title,
      teacherId: quiz.teacherId,
      subject: quiz.subject,
      className: state.currentAttempt.className,
      studentUserId: state.currentAttempt.studentUserId,
      studentFirstName: state.currentAttempt.studentFirstName,
      studentLastName: state.currentAttempt.studentLastName,
      profileId: state.currentAttempt.profileId,
      score: state.currentAttempt.score,
      total,
      percent,
      scoreText: `${scoreOverTen}/10`,
      detail: `Đúng ${state.currentAttempt.score}/${total}, sai ${wrong.length}`,
      createdAt: formatNow(),
      questionReview: review,
      recommendations,
    });
    saveData();
    renderAll();
  }, 250);
}

function showCheatingResult(message) {
  if (!state.currentAttempt) return;
  removeAntiCheatListeners();
  el.quizSection.classList.add("active");
  el.quizBox.classList.remove("active");
  el.resultBox.classList.add("active");
  el.resultBox.classList.add("cheating");
  el.resultSummaryGrid.innerHTML = [
    { title: "Tổng điểm", value: "0/10" },
    { title: "Tỷ lệ", value: "0%" },
    { title: "Trạng thái", value: "Bị hủy" },
  ]
    .map(
      (item) =>
        `<div class="summary-card"><strong>${escapeHtml(item.title)}</strong><div>${escapeHtml(item.value)}</div></div>`,
    )
    .join("");
  el.resultAnalysis.innerHTML = `<div class="analysis-card"><strong>Bạn gian lận</strong><div>${escapeHtml(message)}</div><div>Mức điểm: 0/10, 0%</div></div>`;
  el.resultReviewList.innerHTML = `<div class="review-card"><strong>Quiz bị hủy</strong><div>Bài làm đã bị hủy do rời tab hoặc hành vi không hợp lệ.</div></div>`;
  el.resultRecommendations.innerHTML = `<div class="recommend-card"><strong>Thông báo</strong><div>Quiz này đã bị hủy và bạn nhận 0 điểm.</div></div>`;
  if (el.quizActions) {
    el.quizActions.style.display = "flex";
    if (el.tryAgainBtn) el.tryAgainBtn.style.display = "none";
    if (el.goHomeBtn) el.goHomeBtn.style.display = "inline-flex";
  }
  el.progressValue.textContent = "0%";
  el.circularProgress.style.background = `conic-gradient(#e03b48 0deg, rgba(255, 0, 0, 0.08) 0deg)`;
  el.scoreText.textContent = "Bạn gian lận 0 điểm";
}

function setProgress(percent, color = "#0a8f83") {
  el.progressValue.textContent = `${percent}%`;
  el.circularProgress.style.background = `conic-gradient(${color} ${percent * 3.6}deg, rgba(24, 49, 83, 0.08) 0deg)`;
}

function retryQuiz() {
  if (!state.currentAttempt) return;
  const quiz = findQuiz(state.currentAttempt.quizId);
  if (!quiz) return;
  state.currentAttempt.currentIndex = 0;
  state.currentAttempt.answers = {};
  state.currentAttempt.review = [];
  state.currentAttempt.score = 0;
  state.currentAttempt.cheating = false;
  state.currentAttempt.shuffledQuestions = shuffleArray([...quiz.questions]);
  state.currentAttempt.wrongAttempts = {};
  if (el.quizActions) el.quizActions.style.display = "none";
  addAntiCheatListeners();
  el.quizSection.classList.add("active");
  el.resultBox.classList.remove("active");
  el.resultBox.classList.remove("cheating");
  el.quizBox.classList.add("active");
  renderCurrentQuestion();
  showToast("Bạn có thể làm lại quiz");
}

function leaveQuizToHome() {
  el.quizBox.classList.remove("active");
  el.resultBox.classList.remove("active");
  el.resultBox.classList.remove("cheating");
  if (el.quizActions) el.quizActions.style.display = "none";

  removeAntiCheatListeners();

  setTimeout(() => {
    el.quizSection.classList.remove("active");
    closeQuizState();
    showView("home");
  }, 250);
}

function failStudentAttempt(message) {
  if (!state.currentAttempt) return;
  const quiz = findQuiz(state.currentAttempt.quizId);
  if (quiz) {
    state.data.submissions.unshift({
      id: createId("submission"),
      quizId: quiz.id,
      quizTitle: quiz.title,
      teacherId: quiz.teacherId,
      subject: quiz.subject,
      className: state.currentAttempt.className,
      studentUserId: state.currentAttempt.studentUserId,
      studentFirstName: state.currentAttempt.studentFirstName,
      studentLastName: state.currentAttempt.studentLastName,
      profileId: state.currentAttempt.profileId,
      score: 0,
      total: quiz.questions.length,
      percent: 0,
      scoreText: "0/10",
      detail: "Bài làm bị hủy vì rời khỏi tab làm quiz!",
      createdAt: formatNow(),
      questionReview: [],
      recommendations: [],
    });
    saveData();
    renderAll();
  }
  showCheatingResult(message);
  showToast(message);
}

function closeQuizState() {
  state.currentAttempt = null;
  el.quizSection.classList.remove("active");
  el.quizBox.classList.remove("active");
  el.resultBox.classList.remove("active");
  el.resultBox.classList.remove("cheating");
  if (el.quizActions) el.quizActions.style.display = "none";
}

function getVisibleQuizzes() {
  return state.data.quizzes.filter((quiz) => {
    if (!Array.isArray(quiz.questions) || !quiz.questions.length) return false;
    const visibility = quiz.visibility || "public";
    return visibility === "public";
  });
}

function labelQuizVisibility(visibility) {
  return "Công khai";
}

function upsertStudentProfile(attempt, quiz, percent, total) {
  let profile = state.data.studentProfiles.find(
    (item) => item.id === attempt.profileId,
  );
  if (!profile) {
    profile = {
      id: attempt.profileId,
      firstName: attempt.studentFirstName,
      lastName: attempt.studentLastName,
      className: attempt.className,
      history: [],
      subjectStats: {},
      weakSubjects: [],
      updatedAt: formatNow(),
    };
    state.data.studentProfiles.unshift(profile);
  }
  profile.firstName = attempt.studentFirstName;
  profile.lastName = attempt.studentLastName;
  profile.className = attempt.className;
  profile.history.unshift({
    quizId: quiz.id,
    title: quiz.title,
    subject: quiz.subject,
    score: attempt.score,
    total,
    percent,
    createdAt: formatNow(),
  });
  const stats = profile.subjectStats[quiz.subject] || {
    correct: 0,
    total: 0,
    attempts: 0,
  };
  stats.correct += attempt.score;
  stats.total += total;
  stats.attempts += 1;
  profile.subjectStats[quiz.subject] = stats;
  profile.weakSubjects = getWeakSubjects(profile);
  profile.updatedAt = formatNow();
  return profile;
}

function getWeakSubjects(profile) {
  return Object.entries(profile.subjectStats || {})
    .map(([subject, stats]) => ({
      subject,
      rate: stats.total ? Math.round((stats.correct / stats.total) * 100) : 0,
    }))
    .sort((a, b) => a.rate - b.rate)
    .filter((item) => item.rate < 70)
    .map((item) => item.subject);
}

function getRecommendedQuizzes(profile, currentQuizId, preferredSubject) {
  const weak = getWeakSubjects(profile);
  const subjects = [...new Set([preferredSubject, ...weak].filter(Boolean))];
  return getVisibleQuizzes()
    .filter((quiz) => quiz.id !== currentQuizId)
    .filter((quiz) =>
      subjects.length ? subjects.includes(quiz.subject) : true,
    )
    .sort((a, b) => {
      const aRank = weak.includes(a.subject)
        ? 0
        : a.subject === preferredSubject
          ? 1
          : 2;
      const bRank = weak.includes(b.subject)
        ? 0
        : b.subject === preferredSubject
          ? 1
          : 2;
      return aRank - bRank;
    });
}

function isTeacher() {
  return state.currentUser?.role === "teacher";
}

function isAdmin() {
  return state.currentUser?.role === "admin";
}

function isStudent() {
  return state.currentUser?.role === "student";
}

function findQuiz(id) {
  return state.data.quizzes.find((item) => item.id === id);
}

function findSupport(id) {
  return state.data.supports.find((item) => item.id === id);
}

function findUserByEmail(email) {
  return [...state.data.admins, ...state.data.teachers].find(
    (item) => item.email === email,
  );
}

function getProfileId(firstName, lastName, className) {
  return [
    className.trim().toLowerCase(),
    lastName.trim().toLowerCase(),
    firstName.trim().toLowerCase(),
  ].join("::");
}

function labelQuestionType(type) {
  return (
    {
      single: "Trắc nghiệm",
      truefalse: "Đúng/Sai",
    }[type] || "Câu hỏi"
  );
}

function labelQuizStatus(status) {
  return (
    {
      published: "Đã xuất bản",
      public: "Đã xuất bản",
      restricted: "Đã xuất bản",
    }[status] || status
  );
}

function formatAnswerKeys(keys, options) {
  return keys
    .map((key) => {
      const option = options.find((item) => item.key === key);
      return option ? `${option.key}. ${option.text}` : key;
    })
    .join(", ");
}

function cleanList(values) {
  return [
    ...new Set(
      (values || []).map((item) => String(item).trim()).filter(Boolean),
    ),
  ];
}

function formatNow() {
  return new Date().toLocaleString("vi-VN");
}

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function showToast(message) {
  clearTimeout(state.toastTimer);
  el.toast.textContent = message;
  el.toast.classList.add("show");
  state.toastTimer = setTimeout(() => el.toast.classList.remove("show"), 2800);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function preventDefault(event) {
  event.preventDefault();
  return false;
}

function addAntiCheatListeners() {
  document.addEventListener("visibilitychange", handleVisibilityChange);

  document.addEventListener("contextmenu", preventDefault);
  document.addEventListener("selectstart", preventDefault);
  document.addEventListener("copy", preventDefault);
  document.addEventListener("cut", preventDefault);
  document.addEventListener("paste", preventDefault);

  document.addEventListener("keydown", handleKeyDown);
}

function removeAntiCheatListeners() {
  document.removeEventListener("visibilitychange", handleVisibilityChange);
  document.removeEventListener("contextmenu", preventDefault);
  document.removeEventListener("selectstart", preventDefault);
  document.removeEventListener("copy", preventDefault);
  document.removeEventListener("cut", preventDefault);
  document.removeEventListener("paste", preventDefault);
  document.removeEventListener("keydown", handleKeyDown);
}

function handleVisibilityChange() {
  if (document.hidden && state.currentAttempt) {
    state.currentAttempt.cheating = true;
    showResultBox();
  }
}

function handleKeyDown(event) {
  if (
    event.ctrlKey &&
    (event.key === "a" ||
      event.key === "x" ||
      event.key === "c" ||
      event.key === "v")
  ) {
    event.preventDefault();
    showToast("Phát hiện gian lận");
    if (state.currentAttempt) {
      state.currentAttempt.cheating = true;
      showResultBox();
    }
  }
}

function initializeQuestionEditor() {
  return;
}

function addQuestionToEditor(index) {
  const editor = document.getElementById("question-editor");
  if (!editor) return;

  const questionDiv = document.createElement("div");
  questionDiv.className = "question-item";
  questionDiv.setAttribute("data-question-index", index);

  questionDiv.innerHTML = `
    <h4>Câu hỏi ${index + 1}</h4>
    <textarea
      class="question-prompt"
      rows="3"
      placeholder="Nhập nội dung câu hỏi"
    ></textarea>

    <div class="option-builder-grid">
      <input type="text" class="option-a" placeholder="Đáp án A" />
      <input type="text" class="option-b" placeholder="Đáp án B" />
      <input type="text" class="option-c" placeholder="Đáp án C" />
      <input type="text" class="option-d" placeholder="Đáp án D" />
    </div>

    <select class="question-type">
      <option value="single">Trắc nghiệm</option>
      <option value="truefalse">Đúng/Sai</option>
    </select>

    <div class="answer-picker-box single-answer-box">
      <label>Chọn đáp án đúng</label>
      <div class="radio-grid">
        <label><input type="radio" name="q${index}-correct" value="A" /> A</label>
        <label><input type="radio" name="q${index}-correct" value="B" /> B</label>
        <label><input type="radio" name="q${index}-correct" value="C" /> C</label>
        <label><input type="radio" name="q${index}-correct" value="D" /> D</label>
      </div>
    </div>
  `;

  editor.appendChild(questionDiv);

  const typeSelect = questionDiv.querySelector(".question-type");
  typeSelect.addEventListener("change", function () {
    const singleBox = questionDiv.querySelector(".single-answer-box");
    if (this.value === "single") {
      singleBox.classList.remove("hidden");
    } else {
      singleBox.classList.add("hidden");
    }
  });
}

function switchBulkToManual() {
  const input = document.getElementById("bulk-question-input").value.trim();
  if (!input) return showToast("Hãy nhập câu hỏi theo định dạng");
  const questions = parseBulkQuestions(input);
  if (!questions.length) return showToast("Không tìm thấy câu hỏi hợp lệ");

  if (!state.draftQuiz) {
    state.draftQuiz = {
      settings: {},
      questions: [],
      bulkParsedQuestions: [],
      currentBulkIndex: null,
    };
  }

  state.draftQuiz.bulkParsedQuestions = questions;
  document.getElementById("bulk-question-input").value = "";
  document.getElementById("question-input-mode").value = "manual";
  syncQuestionInputModeUI();

  const container = document.getElementById("questions-container");
  container.innerHTML = "";

  questions.forEach((question, index) => {
    createNewQuestionForm();
    const lastPanel = container.querySelector(
      ".question-form-panel:last-child",
    );
    if (lastPanel) {
      lastPanel.querySelector(".question-prompt").value = question.prompt;
      lastPanel.querySelector(".option-a").value = question.options[0].text;
      lastPanel.querySelector(".option-b").value = question.options[1].text;
      lastPanel.querySelector(".option-c").value = question.options[2].text;
      lastPanel.querySelector(".option-d").value = question.options[3].text;
      lastPanel.querySelector(".question-type").value = question.type;

      const typeSelect = lastPanel.querySelector(".question-type");
      typeSelect.dispatchEvent(new Event("change"));
    }
  });

  showToast(`Đã tạo thành công. Tạo ${questions.length} câu hỏi.`);
}
