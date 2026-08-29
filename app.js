/**
 * ApexTasks - Pro Dashboard Application Logic
 * Pure Vanilla JavaScript with LocalStorage Persistence
 */

(function () {
  'use strict';

  // Constants & Storage Keys
  const STORAGE_KEY_TASKS = 'apextasks_db_tasks_v1';
  const STORAGE_KEY_VIEW = 'apextasks_db_view_v1';
  const STORAGE_KEY_SORT = 'apextasks_db_sort_v1';

  // State Management
  let state = {
    tasks: [],
    activeView: 'all',          // 'all', 'today', 'upcoming', 'starred', 'completed'
    activeCategory: 'all',      // 'all', 'Work', 'Personal', 'Design', 'Development', 'Health'
    priorityFilter: 'all',      // 'all', 'urgent', 'high', 'medium', 'low'
    sortBy: 'created-desc',     // 'created-desc', 'created-asc', 'duedate-asc', 'priority-desc', 'title-asc'
    searchQuery: '',
    viewMode: 'list',           // 'list' or 'grid'
    modalSubtasks: []           // Transient subtask list for task modal
  };

  // Id of the task card currently being dragged (HTML5 Drag and Drop API), null when idle
  let draggedTaskId = null;

  // Initial Sample Tasks (Populated on first visit)
  const SAMPLE_TASKS = [
    {
      id: 'task_' + (Date.now() - 50000),
      title: 'Design Mobile Payment Checkout Flow',
      description: 'Create high-fidelity wireframes in Figma with Flutterwave and Stripe integration states.',
      category: 'Design',
      priority: 'urgent',
      dueDate: getRelativeDateStr(1),
      completed: false,
      starred: true,
      subtasks: [
        { id: 'st_1', text: 'Define screen flow & modal triggers', completed: true },
        { id: 'st_2', text: 'Design card details input component', completed: true },
        { id: 'st_3', text: 'Add interactive error & success feedback', completed: false }
      ],
      createdAt: Date.now() - 50000
    },
    {
      id: 'task_' + (Date.now() - 40000),
      title: 'Implement User Auth Email Verification',
      description: 'Send tokenized activation links via Resend API and display notification banner on login.',
      category: 'Development',
      priority: 'high',
      dueDate: getRelativeDateStr(0),
      completed: false,
      starred: false,
      subtasks: [
        { id: 'st_4', text: 'Configure email template helper', completed: true },
        { id: 'st_5', text: 'Add token expiration verification handler', completed: false }
      ],
      createdAt: Date.now() - 40000
    },
    {
      id: 'task_' + (Date.now() - 30000),
      title: 'Quarterly Strategic Roadmap Review',
      description: 'Evaluate Q3 metrics, product analytics, and finalize key deliverables for upcoming sprint.',
      category: 'Work',
      priority: 'medium',
      dueDate: getRelativeDateStr(4),
      completed: false,
      starred: true,
      subtasks: [
        { id: 'st_6', text: 'Compile analytics summary deck', completed: false }
      ],
      createdAt: Date.now() - 30000
    },
    {
      id: 'task_' + (Date.now() - 20000),
      title: 'Weekly 5k Outdoor Run & Cardio',
      description: 'Maintain health routine and track pace with smartwatch fitness log.',
      category: 'Health',
      priority: 'low',
      dueDate: getRelativeDateStr(2),
      completed: true,
      starred: false,
      subtasks: [],
      createdAt: Date.now() - 20000
    },
    {
      id: 'task_' + (Date.now() - 10000),
      title: 'Personal Budget & Expense Audit',
      description: 'Review monthly subscription fees, utility bills, and savings goal allocation.',
      category: 'Personal',
      priority: 'medium',
      dueDate: getRelativeDateStr(-1),
      completed: true,
      starred: false,
      subtasks: [
        { id: 'st_7', text: 'Export bank transaction CSV', completed: true }
      ],
      createdAt: Date.now() - 10000
    }
  ];

  // Helper for generating YYYY-MM-DD relative dates
  function getRelativeDateStr(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  }

  // DOM Elements Initialization
  const DOM = {
    currentDateDisplay: document.getElementById('currentDateDisplay'),
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    openAddTaskBtn: document.getElementById('openAddTaskBtn'),
    backupBtn: document.getElementById('backupBtn'),
    
    // Sidebar
    navItems: document.querySelectorAll('.sidebar .nav-list .nav-item[data-view]'),
    categoryItems: document.querySelectorAll('.category-item[data-category]'),
    clearCompletedBtn: document.getElementById('clearCompletedBtn'),
    loadDemoDataBtn: document.getElementById('loadDemoDataBtn'),

    // Nav Counters
    countAll: document.getElementById('countAll'),
    countToday: document.getElementById('countToday'),
    countUpcoming: document.getElementById('countUpcoming'),
    countStarred: document.getElementById('countStarred'),
    countCompleted: document.getElementById('countCompleted'),
    catCountWork: document.getElementById('catCountWork'),
    catCountPersonal: document.getElementById('catCountPersonal'),
    catCountDesign: document.getElementById('catCountDesign'),
    catCountDev: document.getElementById('catCountDev'),
    catCountHealth: document.getElementById('catCountHealth'),

    // Dashboard Stats
    statTotalValue: document.getElementById('statTotalValue'),
    statTotalSubtext: document.getElementById('statTotalSubtext'),
    statCompletionRate: document.getElementById('statCompletionRate'),
    statProgressBar: document.getElementById('statProgressBar'),
    statCircleProgress: document.getElementById('statCircleProgress'),
    statPendingValue: document.getElementById('statPendingValue'),
    statPendingSubtext: document.getElementById('statPendingSubtext'),
    statHighPriorityValue: document.getElementById('statHighPriorityValue'),
    statHighPrioritySubtext: document.getElementById('statHighPrioritySubtext'),

    // Toolbar Controls
    activeViewTitle: document.getElementById('activeViewTitle'),
    activeViewCount: document.getElementById('activeViewCount'),
    priorityFilterSelect: document.getElementById('priorityFilterSelect'),
    sortBySelect: document.getElementById('sortBySelect'),
    viewModeListBtn: document.getElementById('viewModeListBtn'),
    viewModeGridBtn: document.getElementById('viewModeGridBtn'),

    // Task Workspace
    tasksContainer: document.getElementById('tasksContainer'),
    emptyState: document.getElementById('emptyState'),
    emptyStateTitle: document.getElementById('emptyStateTitle'),
    emptyStateDesc: document.getElementById('emptyStateDesc'),
    emptyStateCreateBtn: document.getElementById('emptyStateCreateBtn'),

    // Task Modal
    taskModal: document.getElementById('taskModal'),
    modalTitle: document.getElementById('modalTitle'),
    taskForm: document.getElementById('taskForm'),
    taskIdInput: document.getElementById('taskIdInput'),
    taskTitleInput: document.getElementById('taskTitleInput'),
    taskDescInput: document.getElementById('taskDescInput'),
    taskCategorySelect: document.getElementById('taskCategorySelect'),
    taskPrioritySelect: document.getElementById('taskPrioritySelect'),
    taskDueDateInput: document.getElementById('taskDueDateInput'),
    taskStarredCheckbox: document.getElementById('taskStarredCheckbox'),
    subtaskNewInput: document.getElementById('subtaskNewInput'),
    addSubtaskBtn: document.getElementById('addSubtaskBtn'),
    subtaskListModal: document.getElementById('subtaskListModal'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    cancelTaskBtn: document.getElementById('cancelTaskBtn'),

    // Backup Modal
    backupModal: document.getElementById('backupModal'),
    closeBackupModalBtn: document.getElementById('closeBackupModalBtn'),
    exportJsonBtn: document.getElementById('exportJsonBtn'),
    importJsonBtn: document.getElementById('importJsonBtn'),
    importJsonInput: document.getElementById('importJsonInput'),

    // Toast Container
    toastContainer: document.getElementById('toastContainer')
  };

  // Initialization Handler
  function init() {
    renderCurrentDate();
    loadStateFromStorage();
    DOM.sortBySelect.value = state.sortBy;
    setupEventListeners();
    renderApp();
  }

  // LocalStorage Operations
  function loadStateFromStorage() {
    try {
      const savedTasks = localStorage.getItem(STORAGE_KEY_TASKS);
      if (savedTasks) {
        state.tasks = JSON.parse(savedTasks);
      } else {
        // Load default demo tasks if first time
        state.tasks = [...SAMPLE_TASKS];
        saveTasksToStorage();
      }

      const savedView = localStorage.getItem(STORAGE_KEY_VIEW);
      if (savedView) {
        state.viewMode = savedView;
      }

      const savedSort = localStorage.getItem(STORAGE_KEY_SORT);
      if (savedSort) {
        state.sortBy = savedSort;
      }
    } catch (err) {
      console.error('Error reading WebStorage:', err);
      state.tasks = [...SAMPLE_TASKS];
    }
  }

  function saveTasksToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(state.tasks));
    } catch (err) {
      console.error('Error writing to WebStorage:', err);
      showToast('Failed to save data to WebStorage', 'danger');
    }
  }

  function saveViewPreference() {
    try {
      localStorage.setItem(STORAGE_KEY_VIEW, state.viewMode);
    } catch (err) {
      console.error('Error writing view preference:', err);
    }
  }

  function saveSortPreference() {
    try {
      localStorage.setItem(STORAGE_KEY_SORT, state.sortBy);
    } catch (err) {
      console.error('Error writing sort preference:', err);
    }
  }

  // Render Date Banner
  function renderCurrentDate() {
    const now = new Date();
    const options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
    DOM.currentDateDisplay.textContent = now.toLocaleDateString('en-US', options);
  }

  // Core Render Trigger
  function renderApp() {
    renderStats();
    renderSidebarCounts();
    renderTaskList();
  }

  // Analytics & Metric Stats Calculation
  function renderStats() {
    const total = state.tasks.length;
    const completedCount = state.tasks.filter(t => t.completed).length;
    const pendingCount = total - completedCount;
    const completionPercentage = total > 0 ? Math.round((completedCount / total) * 100) : 0;
    
    // High priority includes urgent and high
    const highPriorityCount = state.tasks.filter(t => !t.completed && (t.priority === 'urgent' || t.priority === 'high')).length;

    DOM.statTotalValue.textContent = total;
    DOM.statTotalSubtext.textContent = total === 1 ? '1 task managed' : `${total} tasks managed`;

    DOM.statCompletionRate.textContent = `${completionPercentage}%`;
    DOM.statProgressBar.style.width = `${completionPercentage}%`;
    DOM.statCircleProgress.setAttribute('stroke-dasharray', `${completionPercentage}, 100`);

    DOM.statPendingValue.textContent = pendingCount;
    DOM.statPendingSubtext.textContent = pendingCount === 0 ? 'All caught up!' : `${pendingCount} item${pendingCount > 1 ? 's' : ''} in queue`;

    DOM.statHighPriorityValue.textContent = highPriorityCount;
    DOM.statHighPrioritySubtext.textContent = highPriorityCount === 0 ? 'No urgent bottlenecks' : `${highPriorityCount} require priority focus`;
  }

  // Render Sidebar Badge Numbers
  function renderSidebarCounts() {
    const todayStr = getRelativeDateStr(0);

    DOM.countAll.textContent = state.tasks.length;
    DOM.countToday.textContent = state.tasks.filter(t => !t.completed && t.dueDate === todayStr).length;
    DOM.countUpcoming.textContent = state.tasks.filter(t => !t.completed && t.dueDate && t.dueDate > todayStr).length;
    DOM.countStarred.textContent = state.tasks.filter(t => t.starred).length;
    DOM.countCompleted.textContent = state.tasks.filter(t => t.completed).length;

    // Categories
    DOM.catCountWork.textContent = state.tasks.filter(t => t.category === 'Work').length;
    DOM.catCountPersonal.textContent = state.tasks.filter(t => t.category === 'Personal').length;
    DOM.catCountDesign.textContent = state.tasks.filter(t => t.category === 'Design').length;
    DOM.catCountDev.textContent = state.tasks.filter(t => t.category === 'Development').length;
    DOM.catCountHealth.textContent = state.tasks.filter(t => t.category === 'Health').length;
  }

  // Filter & Sort Engine
  function getFilteredTasks() {
    const todayStr = getRelativeDateStr(0);

    return state.tasks.filter(task => {
      // 1. Navigation View Filter
      if (state.activeView === 'today' && (task.completed || task.dueDate !== todayStr)) return false;
      if (state.activeView === 'upcoming' && (task.completed || !task.dueDate || task.dueDate <= todayStr)) return false;
      if (state.activeView === 'starred' && !task.starred) return false;
      if (state.activeView === 'completed' && !task.completed) return false;

      // 2. Category Filter
      if (state.activeCategory !== 'all' && task.category !== state.activeCategory) return false;

      // 3. Priority Filter
      if (state.priorityFilter !== 'all' && task.priority !== state.priorityFilter) return false;

      // 4. Search Query Filter
      if (state.searchQuery.trim() !== '') {
        const query = state.searchQuery.toLowerCase();
        const titleMatch = task.title.toLowerCase().includes(query);
        const descMatch = task.description && task.description.toLowerCase().includes(query);
        const subtaskMatch = task.subtasks && task.subtasks.some(st => st.text.toLowerCase().includes(query));
        if (!titleMatch && !descMatch && !subtaskMatch) return false;
      }

      return true;
    }).sort((a, b) => {
      // Manual drag & drop order takes full control and ignores the starred pin below,
      // since Array.prototype.filter above already preserves state.tasks array order.
      if (state.sortBy === 'manual') return 0;

      // Always keep starred tasks on top unless sorting specifically requested
      if (a.starred !== b.starred) return b.starred ? 1 : -1;

      if (state.sortBy === 'created-desc') return b.createdAt - a.createdAt;
      if (state.sortBy === 'created-asc') return a.createdAt - b.createdAt;
      if (state.sortBy === 'duedate-asc') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (state.sortBy === 'priority-desc') {
        const weight = { urgent: 4, high: 3, medium: 2, low: 1 };
        return (weight[b.priority] || 0) - (weight[a.priority] || 0);
      }
      if (state.sortBy === 'title-asc') return a.title.localeCompare(b.title);
      return 0;
    });
  }

  // Render Tasks Container
  function renderTaskList() {
    const tasks = getFilteredTasks();
    DOM.activeViewCount.textContent = `${tasks.length} task${tasks.length === 1 ? '' : 's'}`;

    // Update active view title
    let titleText = 'All Tasks';
    if (state.activeCategory !== 'all') {
      titleText = `${state.activeCategory} Tasks`;
    } else {
      switch (state.activeView) {
        case 'today': titleText = 'Tasks Due Today'; break;
        case 'upcoming': titleText = 'Upcoming Tasks'; break;
        case 'starred': titleText = 'Starred Tasks'; break;
        case 'completed': titleText = 'Completed Tasks'; break;
        default: titleText = 'All Tasks';
      }
    }
    DOM.activeViewTitle.textContent = titleText;

    // View Mode Layout class
    if (state.viewMode === 'grid') {
      DOM.tasksContainer.className = 'tasks-container grid-layout';
      DOM.viewModeGridBtn.classList.add('active');
      DOM.viewModeListBtn.classList.remove('active');
    } else {
      DOM.tasksContainer.className = 'tasks-container list-layout';
      DOM.viewModeListBtn.classList.add('active');
      DOM.viewModeGridBtn.classList.remove('active');
    }

    if (tasks.length === 0) {
      DOM.tasksContainer.innerHTML = '';
      DOM.emptyState.style.display = 'flex';
      if (state.searchQuery) {
        DOM.emptyStateTitle.textContent = 'No matching tasks';
        DOM.emptyStateDesc.textContent = `No items found matching "${state.searchQuery}". Try clearing your search filter.`;
      } else {
        DOM.emptyStateTitle.textContent = 'No tasks found';
        DOM.emptyStateDesc.textContent = 'You have no tasks in this view. Click below to add a new task.';
      }
      return;
    }

    DOM.emptyState.style.display = 'none';
    DOM.tasksContainer.innerHTML = tasks.map(task => createTaskCardHTML(task)).join('');
  }

  // Task Card HTML Generator
  function createTaskCardHTML(task) {
    const isCompleted = task.completed;
    const isStarred = task.starred;

    // Subtask calculation
    const totalSub = task.subtasks ? task.subtasks.length : 0;
    const doneSub = task.subtasks ? task.subtasks.filter(st => st.completed).length : 0;
    const hasSubtasks = totalSub > 0;

    // Priority badge class & text
    let priorityBadge = '';
    if (task.priority === 'urgent') priorityBadge = '<span class="badge badge-urgent">🔴 Urgent</span>';
    else if (task.priority === 'high') priorityBadge = '<span class="badge badge-high">🟠 High</span>';
    else if (task.priority === 'medium') priorityBadge = '<span class="badge badge-medium">🟡 Medium</span>';
    else priorityBadge = '<span class="badge badge-low">🟢 Low</span>';

    // Due Date Display & Overdue Status
    let dueDateHTML = '';
    if (task.dueDate) {
      const todayStr = getRelativeDateStr(0);
      const isOverdue = !isCompleted && task.dueDate < todayStr;
      const dateObj = new Date(task.dueDate + 'T00:00:00');
      const formattedDate = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      dueDateHTML = `
        <span class="due-date-tag ${isOverdue ? 'overdue' : ''}" title="${isOverdue ? 'Overdue task!' : 'Due date'}">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          ${isOverdue ? 'Overdue: ' : ''}${formattedDate}
        </span>
      `;
    }

    // Category Dot class
    const categoryClass = task.category ? `cat-dot-${task.category.toLowerCase().substring(0, 4)}` : 'cat-dot-all';

    // Interactive Subtasks list HTML (rendered in Grid mode or if expanded)
    let subtasksHTML = '';
    if (hasSubtasks && state.viewMode === 'grid') {
      subtasksHTML = `
        <div class="subtasks-interactive-list">
          ${task.subtasks.map(st => `
            <div class="subtask-item ${st.completed ? 'completed' : ''}" onclick="window.ApexApp.toggleSubtask('${task.id}', '${st.id}', event)">
              <div class="subtask-checkbox-sm">
                ${st.completed ? '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
              </div>
              <span>${escapeHTML(st.text)}</span>
            </div>
          `).join('')}
        </div>
      `;
    }

    return `
      <div class="task-card ${isCompleted ? 'completed' : ''}" data-task-id="${task.id}" draggable="true">
        <div class="drag-handle" title="Drag to reorder or drop on a sidebar category/view">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="9" cy="6" r="1.5"></circle><circle cx="15" cy="6" r="1.5"></circle>
            <circle cx="9" cy="12" r="1.5"></circle><circle cx="15" cy="12" r="1.5"></circle>
            <circle cx="9" cy="18" r="1.5"></circle><circle cx="15" cy="18" r="1.5"></circle>
          </svg>
        </div>
        <div class="task-left">
          <button class="task-checkbox-btn" onclick="window.ApexApp.toggleComplete('${task.id}')" title="${isCompleted ? 'Mark incomplete' : 'Mark complete'}">
            ${isCompleted ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
          </button>
          
          <div class="task-details">
            <div class="task-title-row">
              <span class="task-title">${escapeHTML(task.title)}</span>
              <button class="star-btn ${isStarred ? 'starred' : ''}" onclick="window.ApexApp.toggleStar('${task.id}')" title="${isStarred ? 'Unstar task' : 'Star task'}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="${isStarred ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
              </button>
            </div>

            ${task.description ? `<p class="task-desc">${escapeHTML(task.description)}</p>` : ''}

            <div class="task-meta-row">
              ${priorityBadge}

              ${task.category ? `
                <span class="category-tag">
                  <span class="cat-dot ${categoryClass}"></span>
                  ${escapeHTML(task.category)}
                </span>
              ` : ''}

              ${dueDateHTML}

              ${hasSubtasks ? `
                <span class="subtask-progress-tag">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="9 11 12 14 22 4"></polyline>
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
                  </svg>
                  ${doneSub}/${totalSub} subtasks
                </span>
              ` : ''}
            </div>

            ${subtasksHTML}
          </div>
        </div>

        <div class="task-actions">
          <button class="action-btn" onclick="window.ApexApp.openEditModal('${task.id}')" title="Edit Task">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
          </button>
          <button class="action-btn delete-btn" onclick="window.ApexApp.deleteTask('${task.id}')" title="Delete Task">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      </div>
    `;
  }

  // Event Listeners Setup
  function setupEventListeners() {
    // Navigation Views Click
    DOM.navItems.forEach(item => {
      item.addEventListener('click', () => {
        DOM.navItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        state.activeView = item.dataset.view;
        renderApp();
      });
    });

    // Category Filter Click
    DOM.categoryItems.forEach(item => {
      item.addEventListener('click', () => {
        DOM.categoryItems.forEach(c => c.classList.remove('active'));
        item.classList.add('active');
        state.activeCategory = item.dataset.category;
        renderApp();
      });
    });

    // Search Input
    DOM.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      DOM.clearSearchBtn.style.display = state.searchQuery ? 'block' : 'none';
      renderTaskList();
    });

    DOM.clearSearchBtn.addEventListener('click', () => {
      DOM.searchInput.value = '';
      state.searchQuery = '';
      DOM.clearSearchBtn.style.display = 'none';
      renderTaskList();
    });

    // Priority & Sort Dropdowns
    DOM.priorityFilterSelect.addEventListener('change', (e) => {
      state.priorityFilter = e.target.value;
      renderTaskList();
    });

    DOM.sortBySelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      saveSortPreference();
      renderTaskList();
    });

    // View Switchers
    DOM.viewModeListBtn.addEventListener('click', () => {
      state.viewMode = 'list';
      saveViewPreference();
      renderTaskList();
    });

    DOM.viewModeGridBtn.addEventListener('click', () => {
      state.viewMode = 'grid';
      saveViewPreference();
      renderTaskList();
    });

    // Quick Actions
    DOM.clearCompletedBtn.addEventListener('click', clearCompletedTasks);
    DOM.loadDemoDataBtn.addEventListener('click', resetDemoData);
    DOM.openAddTaskBtn.addEventListener('click', () => openTaskModal());
    DOM.emptyStateCreateBtn.addEventListener('click', () => openTaskModal());

    // Task Modal Controls
    DOM.closeModalBtn.addEventListener('click', closeTaskModal);
    DOM.cancelTaskBtn.addEventListener('click', closeTaskModal);
    DOM.taskForm.addEventListener('submit', handleTaskFormSubmit);

    // Subtask Builder in Modal
    DOM.addSubtaskBtn.addEventListener('click', addSubtaskToModal);
    DOM.subtaskNewInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addSubtaskToModal();
      }
    });

    // Data Backup Modal
    DOM.backupBtn.addEventListener('click', () => DOM.backupModal.style.display = 'flex');
    DOM.closeBackupModalBtn.addEventListener('click', () => DOM.backupModal.style.display = 'none');
    DOM.exportJsonBtn.addEventListener('click', exportDataAsJson);
    DOM.importJsonBtn.addEventListener('click', () => DOM.importJsonInput.click());
    DOM.importJsonInput.addEventListener('change', importDataFromJson);

    // Drag & Drop: reorder task cards within the list/grid
    DOM.tasksContainer.addEventListener('dragstart', handleTaskDragStart);
    DOM.tasksContainer.addEventListener('dragend', handleTaskDragEnd);
    DOM.tasksContainer.addEventListener('dragover', handleContainerDragOver);
    DOM.tasksContainer.addEventListener('drop', handleContainerDrop);

    // Drag & Drop: drop a task card onto the sidebar to move it between categories/views
    DOM.categoryItems.forEach(item => {
      if (item.dataset.category === 'all') return;
      item.addEventListener('dragover', handleSidebarDragOver);
      item.addEventListener('dragleave', handleSidebarDragLeave);
      item.addEventListener('drop', handleCategoryDrop);
    });
    DOM.navItems.forEach(item => {
      if (item.dataset.view !== 'starred' && item.dataset.view !== 'completed') return;
      item.addEventListener('dragover', handleSidebarDragOver);
      item.addEventListener('dragleave', handleSidebarDragLeave);
      item.addEventListener('drop', handleViewDrop);
    });
  }

  // Drag & Drop Implementation (HTML5 Drag and Drop API)
  function handleTaskDragStart(e) {
    const card = e.target.closest('.task-card');
    if (!card) return;

    draggedTaskId = card.dataset.taskId;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', draggedTaskId);
    // Deferred so the browser captures the pre-drag appearance as the drag image
    setTimeout(() => card.classList.add('dragging'), 0);
  }

  function handleTaskDragEnd(e) {
    const card = e.target.closest('.task-card');
    if (card) card.classList.remove('dragging');
    clearDragIndicators();
    draggedTaskId = null;
  }

  function handleContainerDragOver(e) {
    if (!draggedTaskId) return;
    const card = e.target.closest('.task-card');
    if (!card || card.dataset.taskId === draggedTaskId) return;

    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    clearDragIndicators();
    const position = getDragInsertPosition(e, card);
    card.classList.add(position === 'before' ? 'drag-insert-before' : 'drag-insert-after');
  }

  function handleContainerDrop(e) {
    if (!draggedTaskId) return;
    const card = e.target.closest('.task-card');
    if (!card || card.dataset.taskId === draggedTaskId) {
      clearDragIndicators();
      return;
    }

    e.preventDefault();
    const position = getDragInsertPosition(e, card);
    reorderTask(draggedTaskId, card.dataset.taskId, position);
    clearDragIndicators();
  }

  // Decides whether the dragged card should land before or after the hovered card,
  // reading the dominant axis for the current layout (vertical list vs. wrapping grid)
  function getDragInsertPosition(e, targetEl) {
    const rect = targetEl.getBoundingClientRect();
    if (state.viewMode === 'grid') {
      return (e.clientX - rect.left) < rect.width / 2 ? 'before' : 'after';
    }
    return (e.clientY - rect.top) < rect.height / 2 ? 'before' : 'after';
  }

  function clearDragIndicators() {
    DOM.tasksContainer.querySelectorAll('.task-card').forEach(c => {
      c.classList.remove('drag-insert-before', 'drag-insert-after');
    });
  }

  // Reorders the master tasks array (the source of truth for 'manual' sort order)
  function reorderTask(draggedId, targetId, position) {
    const draggedIndex = state.tasks.findIndex(t => t.id === draggedId);
    if (draggedIndex === -1) return;

    const [draggedTask] = state.tasks.splice(draggedIndex, 1);
    let targetIndex = state.tasks.findIndex(t => t.id === targetId);
    if (targetIndex === -1) targetIndex = state.tasks.length;
    if (position === 'after') targetIndex += 1;

    state.tasks.splice(targetIndex, 0, draggedTask);

    const switchedToManual = state.sortBy !== 'manual';
    if (switchedToManual) {
      state.sortBy = 'manual';
      DOM.sortBySelect.value = 'manual';
      saveSortPreference();
    }

    saveTasksToStorage();
    renderApp();
    showToast(switchedToManual ? 'Reordered — switched to Custom Order' : 'Task reordered', 'success');
  }

  function handleSidebarDragOver(e) {
    if (!draggedTaskId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    e.currentTarget.classList.add('drop-target-active');
  }

  function handleSidebarDragLeave(e) {
    e.currentTarget.classList.remove('drop-target-active');
  }

  function handleCategoryDrop(e) {
    if (!draggedTaskId) return;
    e.preventDefault();
    e.currentTarget.classList.remove('drop-target-active');
    moveTaskToCategory(draggedTaskId, e.currentTarget.dataset.category);
  }

  function handleViewDrop(e) {
    if (!draggedTaskId) return;
    e.preventDefault();
    e.currentTarget.classList.remove('drop-target-active');
    const view = e.currentTarget.dataset.view;
    if (view === 'starred') setTaskStarredFromDrop(draggedTaskId);
    else if (view === 'completed') setTaskCompletedFromDrop(draggedTaskId);
  }

  function moveTaskToCategory(taskId, category) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    if (task.category === category) {
      showToast(`Task is already in ${category}`, 'warning');
      return;
    }

    task.category = category;
    saveTasksToStorage();
    renderApp();
    showToast(`Moved "${task.title.substring(0, 28)}" to ${category}`, 'success');
  }

  function setTaskStarredFromDrop(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    if (task.starred) {
      showToast('Task is already starred', 'warning');
      return;
    }

    task.starred = true;
    saveTasksToStorage();
    renderApp();
    showToast(`Starred "${task.title.substring(0, 28)}"`, 'success');
  }

  function setTaskCompletedFromDrop(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    if (task.completed) {
      showToast('Task is already completed', 'warning');
      return;
    }

    task.completed = true;
    saveTasksToStorage();
    renderApp();
    showToast(`Completed "${task.title.substring(0, 28)}" 🎉`, 'success');
  }

  // Task Actions Implementation
  function toggleComplete(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (task) {
      task.completed = !task.completed;
      saveTasksToStorage();
      renderApp();
      showToast(task.completed ? 'Task completed! 🎉' : 'Task marked active', task.completed ? 'success' : 'warning');
    }
  }

  function toggleStar(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (task) {
      task.starred = !task.starred;
      saveTasksToStorage();
      renderApp();
      showToast(task.starred ? 'Task starred!' : 'Task unstarred');
    }
  }

  function toggleSubtask(taskId, subtaskId, event) {
    event.stopPropagation();
    const task = state.tasks.find(t => t.id === taskId);
    if (task && task.subtasks) {
      const sub = task.subtasks.find(s => s.id === subtaskId);
      if (sub) {
        sub.completed = !sub.completed;
        saveTasksToStorage();
        renderApp();
      }
    }
  }

  function deleteTask(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    state.tasks = state.tasks.filter(t => t.id !== taskId);
    saveTasksToStorage();
    renderApp();
    showToast(`Deleted "${task.title.substring(0, 24)}..."`, 'danger');
  }

  function clearCompletedTasks() {
    const completedCount = state.tasks.filter(t => t.completed).length;
    if (completedCount === 0) {
      showToast('No completed tasks to clear', 'warning');
      return;
    }

    state.tasks = state.tasks.filter(t => !t.completed);
    saveTasksToStorage();
    renderApp();
    showToast(`Cleared ${completedCount} completed task${completedCount > 1 ? 's' : ''}`, 'success');
  }

  function resetDemoData() {
    state.tasks = JSON.parse(JSON.stringify(SAMPLE_TASKS));
    saveTasksToStorage();
    renderApp();
    showToast('Reset sample task dataset', 'success');
  }

  // Modal Handlers (Create & Edit)
  function openTaskModal(taskId = null) {
    DOM.taskForm.reset();
    state.modalSubtasks = [];

    if (taskId) {
      const task = state.tasks.find(t => t.id === taskId);
      if (task) {
        DOM.modalTitle.textContent = 'Edit Task';
        DOM.taskIdInput.value = task.id;
        DOM.taskTitleInput.value = task.title;
        DOM.taskDescInput.value = task.description || '';
        DOM.taskCategorySelect.value = task.category || 'Work';
        DOM.taskPrioritySelect.value = task.priority || 'medium';
        DOM.taskDueDateInput.value = task.dueDate || '';
        DOM.taskStarredCheckbox.checked = !!task.starred;
        state.modalSubtasks = task.subtasks ? [...task.subtasks] : [];
      }
    } else {
      DOM.modalTitle.textContent = 'Create New Task';
      DOM.taskIdInput.value = '';
      DOM.taskDueDateInput.value = getRelativeDateStr(0);
    }

    renderModalSubtasks();
    DOM.taskModal.style.display = 'flex';
    DOM.taskTitleInput.focus();
  }

  function closeTaskModal() {
    DOM.taskModal.style.display = 'none';
  }

  function addSubtaskToModal() {
    const val = DOM.subtaskNewInput.value.trim();
    if (!val) return;

    state.modalSubtasks.push({
      id: 'st_' + Date.now() + Math.random().toString(36).substring(2, 6),
      text: val,
      completed: false
    });

    DOM.subtaskNewInput.value = '';
    renderModalSubtasks();
  }

  function removeModalSubtask(subtaskId) {
    state.modalSubtasks = state.modalSubtasks.filter(s => s.id !== subtaskId);
    renderModalSubtasks();
  }

  function renderModalSubtasks() {
    if (state.modalSubtasks.length === 0) {
      DOM.subtaskListModal.innerHTML = '';
      return;
    }

    DOM.subtaskListModal.innerHTML = state.modalSubtasks.map(st => `
      <li class="subtask-builder-item">
        <span>${escapeHTML(st.text)}</span>
        <button type="button" onclick="window.ApexApp.removeModalSubtask('${st.id}')" title="Remove">&times;</button>
      </li>
    `).join('');
  }

  function handleTaskFormSubmit(e) {
    e.preventDefault();
    const title = DOM.taskTitleInput.value.trim();
    if (!title) return;

    const taskId = DOM.taskIdInput.value;
    const description = DOM.taskDescInput.value.trim();
    const category = DOM.taskCategorySelect.value;
    const priority = DOM.taskPrioritySelect.value;
    const dueDate = DOM.taskDueDateInput.value;
    const starred = DOM.taskStarredCheckbox.checked;

    if (taskId) {
      // Update existing
      const task = state.tasks.find(t => t.id === taskId);
      if (task) {
        task.title = title;
        task.description = description;
        task.category = category;
        task.priority = priority;
        task.dueDate = dueDate;
        task.starred = starred;
        task.subtasks = [...state.modalSubtasks];
        showToast('Task updated successfully!', 'success');
      }
    } else {
      // Create new
      const newTask = {
        id: 'task_' + Date.now(),
        title,
        description,
        category,
        priority,
        dueDate,
        completed: false,
        starred,
        subtasks: [...state.modalSubtasks],
        createdAt: Date.now()
      };
      state.tasks.unshift(newTask);
      showToast('New task created!', 'success');
    }

    saveTasksToStorage();
    closeTaskModal();
    renderApp();
  }

  // Export / Import JSON Features
  function exportDataAsJson() {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state.tasks, null, 2));
    const downloadAnchor = document.createElement('a');
    const today = new Date().toISOString().split('T')[0];

    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `apextasks-backup-${today}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Task backup exported to JSON!', 'success');
  }

  function importDataFromJson(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (event) {
      try {
        const importedData = JSON.parse(event.target.result);
        if (Array.isArray(importedData)) {
          state.tasks = importedData;
          saveTasksToStorage();
          renderApp();
          DOM.backupModal.style.display = 'none';
          showToast(`Successfully imported ${importedData.length} tasks!`, 'success');
        } else {
          showToast('Invalid JSON format: Expected array of tasks', 'danger');
        }
      } catch (err) {
        showToast('Error parsing JSON backup file', 'danger');
      }
    };
    reader.readAsText(file);
  }

  // Toast Notification System
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'ℹ️';
    if (type === 'success') icon = '✅';
    if (type === 'danger') icon = '🗑️';
    if (type === 'warning') icon = '⚠️';

    toast.innerHTML = `<span>${icon}</span> <span>${escapeHTML(message)}</span>`;
    DOM.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(50px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // Utility String Escaper
  function escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Global Window Bindings for Inline HTML Onclick Handlers
  window.ApexApp = {
    toggleComplete,
    toggleStar,
    toggleSubtask,
    deleteTask,
    openEditModal: (id) => openTaskModal(id),
    removeModalSubtask
  };

  // Launch application on DOM ready
  document.addEventListener('DOMContentLoaded', init);

})();
