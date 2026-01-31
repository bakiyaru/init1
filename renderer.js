const canvas = document.getElementById("canvas");
const nodesContainer = document.getElementById("nodes");
const connectionsSvg = document.getElementById("connections");
const addNodeButton = document.getElementById("add-node");
const connectModeButton = document.getElementById("connect-mode");
const deleteModeButton = document.getElementById("delete-mode");
const undoButton = document.getElementById("undo");
const redoButton = document.getElementById("redo");
const saveButton = document.getElementById("save");
const pickFolderButton = document.getElementById("pick-folder");
const themeToggle = document.getElementById("theme-toggle");
const nodeColorPicker = document.getElementById("node-color");
const lineColorPicker = document.getElementById("line-color");
const imageInput = document.getElementById("node-image");
const frameImageInput = document.getElementById("frame-image");
const contextMenu = document.getElementById("context-menu");
const detailModal = document.getElementById("detail-modal");
const detailTitleInput = document.getElementById("detail-title");
const detailNotesInput = document.getElementById("detail-notes");
const editTitleButton = document.getElementById("edit-title");
const editNotesButton = document.getElementById("edit-notes");
const detailCloseButton = document.getElementById("detail-close");

const state = {
  nodes: [],
  connections: [],
  selectedNodeId: null,
  connectMode: false,
  deleteMode: false,
  pan: { x: 0, y: 0 },
  zoom: 1,
  history: [],
  future: [],
  frameImage: null,
  saveDirectoryHandle: null
};

const colorTiers = [
  { label: "Altın/Siyah", value: "#c2a24a" },
  { label: "Kırmızı", value: "#c24949" },
  { label: "Sarı", value: "#e5cf50" },
  { label: "Mor", value: "#7e5bc6" },
  { label: "Mavi", value: "#4f86d6" },
  { label: "Yeşil", value: "#50a36a" },
  { label: "Beyaz", value: "#f4f5f8" }
];

const createNode = () => {
  const id = crypto.randomUUID();
  const node = {
    id,
    title: "Yeni Kutucuk",
    notes: "",
    color: nodeColorPicker.value,
    x: 200 + state.nodes.length * 40,
    y: 120 + state.nodes.length * 40,
    image: null,
    text: "Alt kısım notları"
  };
  pushHistory();
  state.nodes.push(node);
  render();
};

const pushHistory = () => {
  state.history.push(JSON.stringify({
    nodes: state.nodes,
    connections: state.connections
  }));
  state.future = [];
};

const applyHistory = (payload) => {
  const parsed = JSON.parse(payload);
  state.nodes = parsed.nodes;
  state.connections = parsed.connections;
  render();
};

const undo = () => {
  if (state.history.length === 0) return;
  state.future.push(JSON.stringify({
    nodes: state.nodes,
    connections: state.connections
  }));
  const payload = state.history.pop();
  applyHistory(payload);
};

const redo = () => {
  if (state.future.length === 0) return;
  state.history.push(JSON.stringify({
    nodes: state.nodes,
    connections: state.connections
  }));
  const payload = state.future.pop();
  applyHistory(payload);
};

const setTheme = (theme) => {
  document.body.classList.toggle("theme-dark", theme === "dark");
  document.body.classList.toggle("theme-light", theme === "light");
  localStorage.setItem("story-theme", theme);
};

const toggleTheme = () => {
  const current = document.body.classList.contains("theme-dark") ? "dark" : "light";
  setTheme(current === "dark" ? "light" : "dark");
};

const updateTransform = () => {
  nodesContainer.style.transform = `translate(${state.pan.x}px, ${state.pan.y}px) scale(${state.zoom})`;
  connectionsSvg.style.transform = nodesContainer.style.transform;
  connectionsSvg.style.transformOrigin = "0 0";
};

const renderConnections = () => {
  connectionsSvg.innerHTML = "";
  state.connections.forEach((connection) => {
    const startAnchor = document.querySelector(`[data-anchor-id='${connection.start}']`);
    const endAnchor = document.querySelector(`[data-anchor-id='${connection.end}']`);
    if (!startAnchor || !endAnchor) return;
    const startRect = startAnchor.getBoundingClientRect();
    const endRect = endAnchor.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const startX = (startRect.left + startRect.width / 2 - canvasRect.left - state.pan.x) / state.zoom;
    const startY = (startRect.top + startRect.height / 2 - canvasRect.top - state.pan.y) / state.zoom;
    const endX = (endRect.left + endRect.width / 2 - canvasRect.left - state.pan.x) / state.zoom;
    const endY = (endRect.top + endRect.height / 2 - canvasRect.top - state.pan.y) / state.zoom;

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const dx = Math.abs(endX - startX) * 0.5;
    const pathData = `M ${startX} ${startY} C ${startX + dx} ${startY}, ${endX - dx} ${endY}, ${endX} ${endY}`;
    path.setAttribute("d", pathData);
    path.setAttribute("stroke", connection.color);
    path.setAttribute("stroke-width", "3");
    path.setAttribute("fill", "none");
    path.dataset.connectionId = connection.id;
    connectionsSvg.appendChild(path);
  });
};

const renderNodes = () => {
  nodesContainer.innerHTML = "";
  state.nodes.forEach((node) => {
    const nodeEl = document.createElement("div");
    nodeEl.className = "node";
    nodeEl.dataset.nodeId = node.id;
    nodeEl.style.left = `${node.x}px`;
    nodeEl.style.top = `${node.y}px`;
    nodeEl.style.color = node.color;

    const frame = document.createElement("div");
    frame.className = "node__frame";

    if (node.image) {
      const img = document.createElement("img");
      img.src = node.image;
      frame.appendChild(img);
    } else {
      frame.innerHTML = `<span>${node.title}</span>`;
    }

    const title = document.createElement("div");
    title.className = "node__title";
    title.textContent = node.title;

    const text = document.createElement("div");
    text.className = "node__text";
    text.contentEditable = true;
    text.textContent = node.text;
    text.addEventListener("input", (event) => {
      node.text = event.target.textContent;
    });

    const help = document.createElement("button");
    help.className = "node__help";
    help.textContent = "?";
    help.addEventListener("click", (event) => {
      event.stopPropagation();
      openDetailModal(node);
    });

    frame.appendChild(help);
    nodeEl.appendChild(frame);
    nodeEl.appendChild(title);
    nodeEl.appendChild(text);

    addAnchors(nodeEl);
    nodeEl.addEventListener("mousedown", (event) => startDragNode(event, node));
    nodeEl.addEventListener("click", () => {
      state.selectedNodeId = node.id;
    });

    nodesContainer.appendChild(nodeEl);
  });
};

const addAnchors = (nodeEl) => {
  const positions = {
    left: [20, 40, 60, 80],
    right: [20, 40, 60, 80],
    top: [30, 60],
    bottom: [30, 60]
  };

  Object.entries(positions).forEach(([side, offsets]) => {
    offsets.forEach((offset, index) => {
      const anchor = document.createElement("div");
      anchor.className = "anchor";
      anchor.dataset.side = side;
      anchor.dataset.anchorId = `${nodeEl.dataset.nodeId}-${side}-${index}`;
      if (side === "left" || side === "right") {
        anchor.style.top = `${offset}%`;
      } else {
        anchor.style.left = `${offset}%`;
      }
      anchor.addEventListener("mousedown", (event) => startAnchorDrag(event, anchor));
      anchor.addEventListener("mouseup", (event) => endAnchorDrag(event, anchor));
      nodeEl.appendChild(anchor);
    });
  });
};

let dragInfo = null;
const startDragNode = (event, node) => {
  if (state.connectMode || state.deleteMode) return;
  if (event.target.classList.contains("anchor")) return;
  dragInfo = {
    node,
    startX: event.clientX,
    startY: event.clientY,
    originX: node.x,
    originY: node.y
  };
  event.preventDefault();
};

window.addEventListener("mousemove", (event) => {
  if (!dragInfo) return;
  const dx = (event.clientX - dragInfo.startX) / state.zoom;
  const dy = (event.clientY - dragInfo.startY) / state.zoom;
  dragInfo.node.x = dragInfo.originX + dx;
  dragInfo.node.y = dragInfo.originY + dy;
  render();
});

window.addEventListener("mouseup", () => {
  if (dragInfo) {
    pushHistory();
  }
  dragInfo = null;
});

let panInfo = null;
canvas.addEventListener("mousedown", (event) => {
  if (event.target !== canvas) return;
  panInfo = {
    startX: event.clientX,
    startY: event.clientY,
    originX: state.pan.x,
    originY: state.pan.y
  };
});

window.addEventListener("mousemove", (event) => {
  if (!panInfo) return;
  state.pan.x = panInfo.originX + (event.clientX - panInfo.startX);
  state.pan.y = panInfo.originY + (event.clientY - panInfo.startY);
  updateTransform();
});

window.addEventListener("mouseup", () => {
  panInfo = null;
});

canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  const delta = -event.deltaY * 0.001;
  state.zoom = Math.min(2.5, Math.max(0.4, state.zoom + delta));
  updateTransform();
});

let pendingAnchor = null;
const startAnchorDrag = (event, anchor) => {
  event.stopPropagation();
  if (!state.connectMode) return;
  pendingAnchor = anchor;
  anchor.style.background = "#f7d37c";
};

const endAnchorDrag = (event, anchor) => {
  event.stopPropagation();
  if (!state.connectMode || !pendingAnchor || pendingAnchor === anchor) return;
  pushHistory();
  state.connections.push({
    id: crypto.randomUUID(),
    start: pendingAnchor.dataset.anchorId,
    end: anchor.dataset.anchorId,
    color: lineColorPicker.value
  });
  pendingAnchor.style.background = "#f4f5f8";
  pendingAnchor = null;
  renderConnections();
};

window.addEventListener("mouseup", () => {
  if (pendingAnchor) {
    pendingAnchor.style.background = "#f4f5f8";
    pendingAnchor = null;
  }
});

const render = () => {
  renderNodes();
  renderConnections();
  updateTransform();
  localStorage.setItem("story-diagram", JSON.stringify({
    nodes: state.nodes,
    connections: state.connections,
    frameImage: state.frameImage
  }));
};

const loadFromStorage = () => {
  const stored = localStorage.getItem("story-diagram");
  if (!stored) return;
  const parsed = JSON.parse(stored);
  state.nodes = parsed.nodes || [];
  state.connections = parsed.connections || [];
  state.frameImage = parsed.frameImage || null;
  applyFrameImage();
  render();
};

const openDatabase = () => new Promise((resolve, reject) => {
  const request = indexedDB.open("story-diagram-db", 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore("handles");
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

const storeHandle = async (key, handle) => {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("handles", "readwrite");
    transaction.objectStore("handles").put(handle, key);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
};

const getHandle = async (key) => {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("handles", "readonly");
    const request = transaction.objectStore("handles").get(key);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
};

const pickSaveFolder = async () => {
  if (!window.showDirectoryPicker) {
    alert("Tarayıcı klasör seçimini desteklemiyor.");
    return;
  }
  const handle = await window.showDirectoryPicker();
  state.saveDirectoryHandle = handle;
  await storeHandle("save-folder", handle);
};

const ensureSaveDirectory = async () => {
  if (!state.saveDirectoryHandle) {
    state.saveDirectoryHandle = await getHandle("save-folder");
  }
  if (!state.saveDirectoryHandle) {
    await pickSaveFolder();
  }
  if (!state.saveDirectoryHandle) return null;
  return await state.saveDirectoryHandle.getDirectoryHandle("save", { create: true });
};

const saveToFile = async () => {
  const payload = JSON.stringify({
    nodes: state.nodes,
    connections: state.connections,
    frameImage: state.frameImage
  }, null, 2);

  const saveDir = await ensureSaveDirectory();
  if (!saveDir) return;
  const fileHandle = await saveDir.getFileHandle("hikaye-diagram.json", { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(payload);
  await writable.close();
};

const handleDelete = (target) => {
  if (!state.deleteMode) return;
  const nodeId = target.closest(".node")?.dataset.nodeId;
  if (nodeId) {
    pushHistory();
    state.nodes = state.nodes.filter((node) => node.id !== nodeId);
    state.connections = state.connections.filter(
      (connection) => !connection.start.startsWith(nodeId) && !connection.end.startsWith(nodeId)
    );
    render();
    return;
  }
  if (target.tagName === "path") {
    const connectionId = target.dataset.connectionId;
    pushHistory();
    state.connections = state.connections.filter((connection) => connection.id !== connectionId);
    renderConnections();
  }
};

const openDetailModal = (node) => {
  state.selectedNodeId = node.id;
  detailTitleInput.value = node.title;
  detailNotesInput.value = node.notes;
  detailTitleInput.disabled = true;
  detailNotesInput.disabled = true;
  detailModal.hidden = false;
};

const saveDetailModal = () => {
  const node = state.nodes.find((item) => item.id === state.selectedNodeId);
  if (!node) return;
  node.title = detailTitleInput.value;
  node.notes = detailNotesInput.value;
  render();
};

editTitleButton.addEventListener("click", () => {
  detailTitleInput.disabled = !detailTitleInput.disabled;
  if (!detailTitleInput.disabled) {
    detailTitleInput.focus();
  }
});

editNotesButton.addEventListener("click", () => {
  detailNotesInput.disabled = !detailNotesInput.disabled;
  if (!detailNotesInput.disabled) {
    detailNotesInput.focus();
  }
});

detailCloseButton.addEventListener("click", () => {
  detailModal.hidden = true;
  saveDetailModal();
});

canvas.addEventListener("click", (event) => {
  handleDelete(event.target);
});

connectionsSvg.addEventListener("click", (event) => {
  handleDelete(event.target);
});

addNodeButton.addEventListener("click", createNode);
connectModeButton.addEventListener("click", () => {
  state.connectMode = !state.connectMode;
  connectModeButton.classList.toggle("active", state.connectMode);
});

deleteModeButton.addEventListener("click", () => {
  state.deleteMode = !state.deleteMode;
  deleteModeButton.classList.toggle("active", state.deleteMode);
});

undoButton.addEventListener("click", undo);
redoButton.addEventListener("click", redo);

pickFolderButton.addEventListener("click", () => {
  pickSaveFolder();
});

saveButton.addEventListener("click", () => {
  saveToFile();
});

themeToggle.addEventListener("click", toggleTheme);

imageInput.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file || !state.selectedNodeId) return;
  const reader = new FileReader();
  reader.onload = () => {
    const node = state.nodes.find((item) => item.id === state.selectedNodeId);
    if (node) {
      pushHistory();
      node.image = reader.result;
      render();
    }
  };
  reader.readAsDataURL(file);
});

const applyFrameImage = () => {
  const value = state.frameImage ? `url(${state.frameImage})` : "none";
  document.documentElement.style.setProperty("--frame-image", value);
};

frameImageInput.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    state.frameImage = reader.result;
    applyFrameImage();
    render();
  };
  reader.readAsDataURL(file);
});

canvas.addEventListener("contextmenu", (event) => {
  event.preventDefault();
  contextMenu.hidden = false;
  contextMenu.style.top = `${event.clientY}px`;
  contextMenu.style.left = `${event.clientX}px`;
});

window.addEventListener("click", (event) => {
  if (!contextMenu.contains(event.target)) {
    contextMenu.hidden = true;
  }
});

contextMenu.addEventListener("click", (event) => {
  const action = event.target.dataset.action;
  if (!action) return;
  contextMenu.hidden = true;
  document.getElementById(action)?.click();
});

const initTheme = () => {
  const saved = localStorage.getItem("story-theme") || "light";
  setTheme(saved);
};

const init = () => {
  initTheme();
  applyFrameImage();
  loadFromStorage();
  if (state.nodes.length === 0) {
    createNode();
  }
};

init();
