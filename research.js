// 研究自動化 - 純前端，資料儲存於瀏覽器 LocalStorage
(function () {
    'use strict';

    const STORAGE_KEY = 'researchAutomationData';

    // 不同範本自動產生的研究子問題
    const TEMPLATES = {
        general: [
            '這個主題的背景與基本定義是什麼？',
            '目前的現況與最新發展為何？',
            '主要的關鍵人物、組織或參與者有哪些？',
            '有哪些重要的數據、統計或證據？',
            '優點、好處或正面影響是什麼？',
            '缺點、風險或負面影響是什麼？',
            '有哪些代表性的案例或實例？',
            '未來的趨勢與可能發展為何？',
            '綜合結論與我的觀點是什麼？'
        ],
        product: [
            '這個產品／市場要解決什麼問題？目標客群是誰？',
            '市場規模與成長趨勢如何？',
            '主要競爭對手有哪些？各自的定位？',
            '競品的優缺點與定價比較？',
            '使用者的真實評價與痛點？',
            '差異化機會與切入點在哪裡？',
            '相關法規、風險或進入門檻？',
            '結論與建議行動方案？'
        ],
        academic: [
            '研究問題與研究目的為何？',
            '相關的關鍵概念與理論基礎？',
            '既有文獻的主要發現與共識？',
            '既有文獻的爭議點與研究缺口？',
            '常用的研究方法與資料來源？',
            '可能的假設或論點？',
            '研究的限制與後續方向？',
            '文獻探討的綜合結論？'
        ],
        decision: [
            '需要做的決策是什麼？評估標準有哪些？',
            '選項 A 的優點是什麼？',
            '選項 A 的缺點與風險是什麼？',
            '選項 B 的優點是什麼？',
            '選項 B 的缺點與風險是什麼？',
            '成本／時間／資源的比較？',
            '其他人的經驗或案例怎麼說？',
            '綜合評估後的最終建議？'
        ],
        blank: []
    };

    // ---------- 資料層 ----------
    let state = load();
    let activeId = null;

    function load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : { projects: [] };
        } catch (e) {
            return { projects: [] };
        }
    }

    function save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    function uid() {
        return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }

    function getProject(id) {
        return state.projects.find(p => p.id === id);
    }

    // ---------- DOM 參考 ----------
    const $ = (id) => document.getElementById(id);
    const projectList = $('projectList');
    const createPanel = $('createPanel');
    const workspace = $('workspace');
    const reportPanel = $('reportPanel');

    // ---------- 建立專案 ----------
    $('newProjectBtn').addEventListener('click', showCreatePanel);
    $('createProjectBtn').addEventListener('click', createProject);
    $('topicInput').addEventListener('keydown', e => { if (e.key === 'Enter') createProject(); });

    function showCreatePanel() {
        activeId = null;
        createPanel.classList.remove('hidden');
        workspace.classList.add('hidden');
        reportPanel.classList.add('hidden');
        $('topicInput').value = '';
        $('templateSelect').value = 'general';
        renderProjectList();
        $('topicInput').focus();
    }

    function createProject() {
        const topic = $('topicInput').value.trim();
        if (!topic) { toast('請先輸入研究主題'); $('topicInput').focus(); return; }
        const tpl = $('templateSelect').value;
        const questions = (TEMPLATES[tpl] || []).map(text => ({
            id: uid(), text, done: false, collapsed: false, sources: []
        }));
        const project = {
            id: uid(),
            topic,
            template: tpl,
            createdAt: new Date().toISOString(),
            questions
        };
        state.projects.unshift(project);
        save();
        openProject(project.id);
        toast('已建立研究專案：' + topic);
    }

    // ---------- 開啟專案 ----------
    function openProject(id) {
        activeId = id;
        createPanel.classList.add('hidden');
        reportPanel.classList.add('hidden');
        workspace.classList.remove('hidden');
        renderProjectList();
        renderWorkspace();
    }

    $('deleteProjectBtn').addEventListener('click', () => {
        const p = getProject(activeId);
        if (!p) return;
        if (!confirm('確定要刪除研究專案「' + p.topic + '」嗎？此動作無法復原。')) return;
        state.projects = state.projects.filter(x => x.id !== activeId);
        save();
        if (state.projects.length) openProject(state.projects[0].id);
        else showCreatePanel();
        toast('已刪除專案');
    });

    // ---------- 新增問題 ----------
    $('addQuestionBtn').addEventListener('click', addQuestion);
    $('newQuestionInput').addEventListener('keydown', e => { if (e.key === 'Enter') addQuestion(); });

    function addQuestion() {
        const input = $('newQuestionInput');
        const text = input.value.trim();
        if (!text) return;
        const p = getProject(activeId);
        p.questions.push({ id: uid(), text, done: false, collapsed: false, sources: [] });
        save();
        input.value = '';
        renderWorkspace();
        renderProjectList();
    }

    // ---------- 渲染側欄 ----------
    function renderProjectList() {
        projectList.innerHTML = '';
        if (!state.projects.length) {
            const li = document.createElement('li');
            li.className = 'empty';
            li.textContent = '尚無研究專案';
            projectList.appendChild(li);
            return;
        }
        state.projects.forEach(p => {
            const li = document.createElement('li');
            if (p.id === activeId) li.classList.add('active');
            const pct = progressOf(p);
            const title = document.createElement('span');
            title.textContent = p.topic;
            const mini = document.createElement('span');
            mini.className = 'mini-progress';
            mini.textContent = pct + '%';
            li.appendChild(title);
            li.appendChild(mini);
            li.addEventListener('click', () => openProject(p.id));
            projectList.appendChild(li);
        });
    }

    function progressOf(p) {
        if (!p.questions.length) return 0;
        const done = p.questions.filter(q => q.done).length;
        return Math.round((done / p.questions.length) * 100);
    }

    // ---------- 渲染工作區 ----------
    function renderWorkspace() {
        const p = getProject(activeId);
        if (!p) return;
        $('wsTitle').textContent = p.topic;
        const pct = progressOf(p);
        $('progressFill').style.width = pct + '%';
        const doneCount = p.questions.filter(q => q.done).length;
        $('progressText').textContent = pct + '%（' + doneCount + '/' + p.questions.length + ' 完成）';

        const list = $('questionList');
        list.innerHTML = '';
        if (!p.questions.length) {
            const empty = document.createElement('p');
            empty.className = 'no-source';
            empty.textContent = '還沒有研究問題，用上方欄位新增一個吧。';
            list.appendChild(empty);
            return;
        }
        p.questions.forEach(q => list.appendChild(renderQuestion(p, q)));
    }

    function renderQuestion(p, q) {
        const card = document.createElement('div');
        card.className = 'question-card' + (q.done ? ' done' : '');

        // 標題列
        const head = document.createElement('div');
        head.className = 'q-head';

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = q.done;
        cb.addEventListener('click', e => e.stopPropagation());
        cb.addEventListener('change', () => {
            q.done = cb.checked;
            save();
            renderWorkspace();
            renderProjectList();
        });

        const title = document.createElement('span');
        title.className = 'q-title';
        title.textContent = q.text;

        const count = document.createElement('span');
        count.className = 'q-count';
        count.textContent = '🔗 ' + q.sources.length;

        const toggle = document.createElement('span');
        toggle.className = 'q-toggle';
        toggle.textContent = q.collapsed ? '展開 ▸' : '收合 ▾';

        const del = document.createElement('button');
        del.className = 'q-del';
        del.title = '刪除問題';
        del.textContent = '✕';
        del.addEventListener('click', e => {
            e.stopPropagation();
            if (!confirm('刪除這個問題與其所有資料來源？')) return;
            p.questions = p.questions.filter(x => x.id !== q.id);
            save();
            renderWorkspace();
            renderProjectList();
        });

        head.appendChild(cb);
        head.appendChild(title);
        head.appendChild(count);
        head.appendChild(toggle);
        head.appendChild(del);
        head.addEventListener('click', () => {
            q.collapsed = !q.collapsed;
            save();
            renderWorkspace();
        });

        // 內容區（資料來源）
        const body = document.createElement('div');
        body.className = 'q-body' + (q.collapsed ? ' collapsed' : '');

        const srcList = document.createElement('ul');
        srcList.className = 'source-list';
        if (!q.sources.length) {
            const none = document.createElement('div');
            none.className = 'no-source';
            none.textContent = '尚未加入資料來源。';
            body.appendChild(none);
        } else {
            q.sources.forEach(s => srcList.appendChild(renderSource(q, s)));
            body.appendChild(srcList);
        }

        // 新增來源
        const add = document.createElement('div');
        add.className = 'add-source';
        const titleIn = mkInput('text', '標題（例如：某篇文章）');
        const urlIn = mkInput('url', '網址 https://…');
        const noteIn = mkInput('text', '重點筆記（選填）');
        noteIn.classList.add('src-note-input');
        const addBtn = document.createElement('button');
        addBtn.className = 'btn secondary-btn small';
        addBtn.textContent = '加入來源';
        const doAdd = () => {
            const t = titleIn.value.trim();
            const u = urlIn.value.trim();
            const n = noteIn.value.trim();
            if (!t && !u && !n) { toast('請至少填寫標題、網址或筆記'); return; }
            q.sources.push({ id: uid(), title: t, url: u, note: n });
            save();
            renderWorkspace();
        };
        addBtn.addEventListener('click', doAdd);
        [titleIn, urlIn, noteIn].forEach(el =>
            el.addEventListener('keydown', e => { if (e.key === 'Enter') doAdd(); }));

        add.appendChild(titleIn);
        add.appendChild(urlIn);
        add.appendChild(noteIn);
        add.appendChild(addBtn);
        body.appendChild(add);

        card.appendChild(head);
        card.appendChild(body);
        return card;
    }

    function renderSource(q, s) {
        const li = document.createElement('li');
        li.className = 'source-item';
        const main = document.createElement('div');
        if (s.url) {
            const a = document.createElement('a');
            a.href = s.url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.textContent = s.title || s.url;
            main.appendChild(a);
        } else if (s.title) {
            const strong = document.createElement('strong');
            strong.textContent = s.title;
            main.appendChild(strong);
        }
        if (s.note) {
            const note = document.createElement('span');
            note.className = 'src-note';
            note.textContent = s.note;
            main.appendChild(note);
        }
        const del = document.createElement('button');
        del.className = 'src-del';
        del.textContent = '✕';
        del.title = '刪除來源';
        del.addEventListener('click', () => {
            q.sources = q.sources.filter(x => x.id !== s.id);
            save();
            renderWorkspace();
        });
        li.appendChild(main);
        li.appendChild(del);
        return li;
    }

    function mkInput(type, placeholder) {
        const el = document.createElement('input');
        el.type = type;
        el.className = 'text-input';
        el.placeholder = placeholder;
        return el;
    }

    // ---------- 產生報告 ----------
    $('reportBtn').addEventListener('click', showReport);
    $('backToWsBtn').addEventListener('click', () => openProject(activeId));
    $('copyReportBtn').addEventListener('click', () => {
        navigator.clipboard.writeText($('reportOutput').textContent)
            .then(() => toast('已複製到剪貼簿'))
            .catch(() => toast('複製失敗，請手動選取'));
    });
    $('downloadReportBtn').addEventListener('click', downloadReport);

    function buildReport(p) {
        const lines = [];
        lines.push('# 研究報告：' + p.topic);
        lines.push('');
        lines.push('> 產生日期：' + new Date().toLocaleString('zh-TW'));
        lines.push('> 完成進度：' + progressOf(p) + '%');
        lines.push('');
        p.questions.forEach((q, i) => {
            lines.push('## ' + (i + 1) + '. ' + q.text + (q.done ? ' ✅' : ''));
            if (!q.sources.length) {
                lines.push('');
                lines.push('_（尚未蒐集資料來源）_');
            } else {
                q.sources.forEach(s => {
                    let line = '- ';
                    if (s.url) line += '[' + (s.title || s.url) + '](' + s.url + ')';
                    else if (s.title) line += '**' + s.title + '**';
                    lines.push(line);
                    if (s.note) lines.push('  - ' + s.note);
                });
            }
            lines.push('');
        });
        return lines.join('\n');
    }

    function showReport() {
        const p = getProject(activeId);
        if (!p) return;
        $('reportOutput').textContent = buildReport(p);
        workspace.classList.add('hidden');
        reportPanel.classList.remove('hidden');
    }

    function downloadReport() {
        const p = getProject(activeId);
        const text = buildReport(p);
        const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = '研究報告_' + p.topic.replace(/[\\/:*?"<>|]/g, '_') + '.md';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast('已下載報告');
    }

    // ---------- Toast ----------
    let toastTimer = null;
    function toast(msg) {
        const el = $('toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
    }

    // ---------- 初始化 ----------
    function init() {
        if (state.projects.length) openProject(state.projects[0].id);
        else showCreatePanel();
    }
    init();
})();
