const canvas = document.getElementById('canvas');
const connectionsSvg = document.getElementById('connections');
const addNodeButton = document.getElementById('add-node');
const connectModeButton = document.getElementById('connect-mode');
const deleteNodeButton = document.getElementById('delete-node');
const boxColorInput = document.getElementById('box-color');
const lineColorInput = document.getElementById('line-color');
const saveButton = document.getElementById('save-diagram');
const backupButton = document.getElementById('backup-diagram');
const restoreButton = document.getElementById('restore-diagram');
const imagePicker = document.getElementById('image-picker');
const addImageButton = document.getElementById('add-image');
const themeToggleButton = document.getElementById('theme-toggle');

const PORT_COUNT = 4;

const state = {
  nodes: [],
  connections: [],
  selectedNodeId: null,
  selectedConnectionId: null,
  connectMode: false,
  pendingConnectionStart: null,
  theme: 'light'
};

const createId = () => `${Date.now()}-${Math.floor(Math.random() * 10000)}`;

const getNodeElement = (id) => canvas.querySelector(`.node[data-id="${id}"]`);

const getPortPosition = (node, portType, portIndex) => {
  const step = node.height / (PORT_COUNT + 1);
  const y = node.y + step * (portIndex + 1);
  const x = portType === 'input' ? node.x : node.x + node.width;
  return { x, y };
};

const setTheme = (theme) => {
  state.theme = theme;
  document.body.classList.toggle('dark', theme === 'dark');
  themeToggleButton.textContent = `Tema: ${theme === 'dark' ? 'Koyu' : 'Acik'}`;
  localStorage.setItem('diagramTheme', theme);
};

const setSelectedNode = (id) => {
  state.selectedNodeId = id;
  state.selectedConnectionId = null;
  document.querySelectorAll('.node').forEach((node) => {
    node.classList.toggle('selected', node.dataset.id === id);
  });
  document.querySelectorAll('.connection-line').forEach((line) => {
    line.classList.remove('selected');
  });
};

const setSelectedConnection = (id) => {
  state.selectedConnectionId = id;
  state.selectedNodeId = null;
  document.querySelectorAll('.node').forEach((node) => node.classList.remove('selected'));
  document.querySelectorAll('.connection-line').forEach((line) => {
    line.classList.toggle('selected', line.dataset.id === id);
  });
};

const updateConnectionPositions = () => {
  state.connections.forEach((connection) => {
    const fromRef = connection.from;
    const toRef = connection.to;
    const from = state.nodes.find((node) => node.id === fromRef.nodeId);
    const to = state.nodes.find((node) => node.id === toRef.nodeId);
    const line = connectionsSvg.querySelector(`line[data-id="${connection.id}"]`);
    if (!from || !to || !line) {
      return;
    }
    const start = getPortPosition(from, fromRef.portType, fromRef.portIndex);
    const end = getPortPosition(to, toRef.portType, toRef.portIndex);
    const startX = start.x;
    const startY = start.y;
    const endX = end.x;
    const endY = end.y;
    line.setAttribute('x1', startX);
    line.setAttribute('y1', startY);
    line.setAttribute('x2', endX);
    line.setAttribute('y2', endY);
  });
};

const createConnectionLine = (connection) => {
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.classList.add('connection-line');
  line.dataset.id = connection.id;
  line.setAttribute('stroke', connection.color);
  line.setAttribute('stroke-width', '3');
  line.addEventListener('click', (event) => {
    event.stopPropagation();
    setSelectedConnection(connection.id);
  });
  connectionsSvg.appendChild(line);
};

const createNodeElement = (node) => {
  const element = document.createElement('div');
  element.className = 'node';
  element.dataset.id = node.id;
  element.style.left = `${node.x}px`;
  element.style.top = `${node.y}px`;
  element.style.width = `${node.width}px`;
  element.style.height = `${node.height}px`;
  element.style.background = node.color;

  const imageWrapper = document.createElement('div');
  imageWrapper.className = 'node__image';
  if (node.image) {
    const img = document.createElement('img');
    img.src = node.image;
    imageWrapper.appendChild(img);
  }

  const content = document.createElement('div');
  content.className = 'node__content';

  const title = document.createElement('input');
  title.className = 'node__title';
  title.placeholder = 'Karakter / Olay / Mekan';
  title.value = node.title || '';
  title.addEventListener('input', () => {
    node.title = title.value;
  });

  const notes = document.createElement('textarea');
  notes.className = 'node__notes';
  notes.placeholder = 'Notlar';
  notes.value = node.notes || '';
  notes.addEventListener('input', () => {
    node.notes = notes.value;
  });

  const resizer = document.createElement('div');
  resizer.className = 'resizer';

  const addPort = (portType, portIndex) => {
    const port = document.createElement('div');
    port.className = `port ${portType}`;
    port.dataset.type = portType;
    port.dataset.index = `${portIndex}`;
    const step = 100 / (PORT_COUNT + 1);
    port.style.top = `${step * (portIndex + 1)}%`;
    port.addEventListener('click', (event) => {
      event.stopPropagation();
      if (!state.connectMode) {
        return;
      }
      setSelectedNode(node.id);
      handleConnectionClick(node.id, portType, portIndex);
    });
    element.appendChild(port);
  };

  for (let i = 0; i < PORT_COUNT; i += 1) {
    addPort('input', i);
    addPort('output', i);
  }

  content.appendChild(title);
  content.appendChild(notes);
  element.appendChild(imageWrapper);
  element.appendChild(content);
  element.appendChild(resizer);

  element.addEventListener('mousedown', (event) => {
    if (event.target.closest('.resizer') || event.target.closest('.port')) {
      return;
    }
    if (event.target.closest('.node__title') || event.target.closest('.node__notes')) {
      return;
    }
    setSelectedNode(node.id);
    const startX = event.clientX;
    const startY = event.clientY;
    const originX = node.x;
    const originY = node.y;

    const onMove = (moveEvent) => {
      node.x = originX + (moveEvent.clientX - startX);
      node.y = originY + (moveEvent.clientY - startY);
      element.style.left = `${node.x}px`;
      element.style.top = `${node.y}px`;
      updateConnectionPositions();
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });

  resizer.addEventListener('mousedown', (event) => {
    event.stopPropagation();
    setSelectedNode(node.id);
    const startX = event.clientX;
    const startY = event.clientY;
    const startWidth = node.width;
    const startHeight = node.height;

    const onMove = (moveEvent) => {
      node.width = Math.max(140, startWidth + (moveEvent.clientX - startX));
      node.height = Math.max(120, startHeight + (moveEvent.clientY - startY));
      element.style.width = `${node.width}px`;
      element.style.height = `${node.height}px`;
      updateConnectionPositions();
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });

  element.addEventListener('click', (event) => {
    event.stopPropagation();
    setSelectedNode(node.id);
  });

  canvas.appendChild(element);
};

const addNode = (x = 120, y = 120) => {
  const node = {
    id: createId(),
    x,
    y,
    width: 220,
    height: 160,
    color: boxColorInput.value,
    title: '',
    notes: '',
    image: null
  };
  state.nodes.push(node);
  createNodeElement(node);
};

const handleConnectionClick = (nodeId, portType, portIndex) => {
  if (!state.pendingConnectionStart) {
    state.pendingConnectionStart = { nodeId, portType, portIndex };
    return;
  }

  if (
    state.pendingConnectionStart.nodeId === nodeId &&
    state.pendingConnectionStart.portType === portType &&
    state.pendingConnectionStart.portIndex === portIndex
  ) {
    return;
  }

  if (state.pendingConnectionStart.portType === portType) {
    state.pendingConnectionStart = null;
    return;
  }

  const start = state.pendingConnectionStart;
  const end = { nodeId, portType, portIndex };
  const from = start.portType === 'output' ? start : end;
  const to = start.portType === 'output' ? end : start;

  const connection = {
    id: createId(),
    from: {
      nodeId: from.nodeId,
      portType: 'output',
      portIndex: from.portIndex
    },
    to: {
      nodeId: to.nodeId,
      portType: 'input',
      portIndex: to.portIndex
    },
    color: lineColorInput.value
  };
  state.connections.push(connection);
  createConnectionLine(connection);
  state.pendingConnectionStart = null;
  updateConnectionPositions();
};

const deleteSelected = () => {
  if (state.selectedNodeId) {
    const nodeIndex = state.nodes.findIndex((node) => node.id === state.selectedNodeId);
    if (nodeIndex >= 0) {
      state.nodes.splice(nodeIndex, 1);
      const element = getNodeElement(state.selectedNodeId);
      if (element) {
        element.remove();
      }
      const remainingConnections = [];
      state.connections.forEach((connection) => {
        if (
          connection.from.nodeId === state.selectedNodeId ||
          connection.to.nodeId === state.selectedNodeId
        ) {
          const line = connectionsSvg.querySelector(`line[data-id="${connection.id}"]`);
          if (line) {
            line.remove();
          }
        } else {
          remainingConnections.push(connection);
        }
      });
      state.connections = remainingConnections;
    }
  } else if (state.selectedConnectionId) {
    state.connections = state.connections.filter((connection) => connection.id !== state.selectedConnectionId);
    const line = connectionsSvg.querySelector(`line[data-id="${state.selectedConnectionId}"]`);
    if (line) {
      line.remove();
    }
  }

  state.selectedNodeId = null;
  state.selectedConnectionId = null;
};

const updateSelectedNodeColor = () => {
  if (!state.selectedNodeId) {
    return;
  }
  const node = state.nodes.find((item) => item.id === state.selectedNodeId);
  if (!node) {
    return;
  }
  node.color = boxColorInput.value;
  const element = getNodeElement(node.id);
  if (element) {
    element.style.background = node.color;
  }
};

const updateSelectedConnectionColor = () => {
  if (!state.selectedConnectionId) {
    return;
  }
  const connection = state.connections.find((item) => item.id === state.selectedConnectionId);
  if (!connection) {
    return;
  }
  connection.color = lineColorInput.value;
  const line = connectionsSvg.querySelector(`line[data-id="${connection.id}"]`);
  if (line) {
    line.setAttribute('stroke', connection.color);
  }
};

const applyImageToSelectedNode = (dataUrl) => {
  if (!state.selectedNodeId) {
    return;
  }
  const node = state.nodes.find((item) => item.id === state.selectedNodeId);
  if (!node) {
    return;
  }
  node.image = dataUrl;
  const element = getNodeElement(node.id);
  if (!element) {
    return;
  }
  const imageWrapper = element.querySelector('.node__image');
  imageWrapper.innerHTML = '';
  const img = document.createElement('img');
  img.src = dataUrl;
  imageWrapper.appendChild(img);
};

const exportData = () => ({
  nodes: state.nodes,
  connections: state.connections
});

const normalizeConnection = (connection) => {
  if (typeof connection.from === 'string') {
    return {
      id: connection.id || createId(),
      from: { nodeId: connection.from, portType: 'output', portIndex: 0 },
      to: { nodeId: connection.to, portType: 'input', portIndex: 0 },
      color: connection.color || lineColorInput.value
    };
  }
  return {
    id: connection.id || createId(),
    from: connection.from,
    to: connection.to,
    color: connection.color || lineColorInput.value
  };
};

const clearCanvas = () => {
  canvas.querySelectorAll('.node').forEach((node) => node.remove());
  connectionsSvg.innerHTML = '';
  state.nodes = [];
  state.connections = [];
  state.selectedNodeId = null;
  state.selectedConnectionId = null;
};

const importData = (data) => {
  clearCanvas();
  if (!data || !Array.isArray(data.nodes)) {
    return;
  }
  data.nodes.forEach((node) => {
    const nodeData = {
      ...node,
      width: node.width || 220,
      height: node.height || 160,
      color: node.color || '#ffd166',
      title: node.title || '',
      notes: node.notes || '',
      image: node.image || null
    };
    state.nodes.push(nodeData);
    createNodeElement(nodeData);
  });
  if (Array.isArray(data.connections)) {
    data.connections.forEach((connection) => {
      const normalized = normalizeConnection(connection);
      state.connections.push(normalized);
      createConnectionLine(normalized);
    });
  }
  updateConnectionPositions();
};

addNodeButton.addEventListener('click', () => {
  addNode(120 + Math.random() * 200, 120 + Math.random() * 200);
});

canvas.addEventListener('dblclick', (event) => {
  if (event.target !== canvas) {
    return;
  }
  const rect = canvas.getBoundingClientRect();
  addNode(event.clientX - rect.left, event.clientY - rect.top);
});

canvas.addEventListener('click', () => {
  setSelectedNode(null);
  state.pendingConnectionStart = null;
});

connectModeButton.addEventListener('click', () => {
  state.connectMode = !state.connectMode;
  state.pendingConnectionStart = null;
  connectModeButton.classList.toggle('active', state.connectMode);
});

deleteNodeButton.addEventListener('click', deleteSelected);

boxColorInput.addEventListener('input', updateSelectedNodeColor);
lineColorInput.addEventListener('input', updateSelectedConnectionColor);

themeToggleButton.addEventListener('click', () => {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
});

addImageButton.addEventListener('click', () => {
  if (!state.selectedNodeId) {
    return;
  }
  imagePicker.click();
});

imagePicker.addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (!file) {
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    applyImageToSelectedNode(reader.result);
    imagePicker.value = '';
  };
  reader.readAsDataURL(file);
});

saveButton.addEventListener('click', async () => {
  const data = exportData();
  await window.diagramAPI.save(data, {});
});

backupButton.addEventListener('click', async () => {
  const data = exportData();
  await window.diagramAPI.backup(data);
});

restoreButton.addEventListener('click', async () => {
  const result = await window.diagramAPI.open();
  if (result && !result.canceled && result.content) {
    importData(JSON.parse(result.content));
  }
});

window.addEventListener('resize', updateConnectionPositions);

const savedTheme = localStorage.getItem('diagramTheme');
if (savedTheme === 'dark' || savedTheme === 'light') {
  setTheme(savedTheme);
} else {
  setTheme('light');
}

addNode();
