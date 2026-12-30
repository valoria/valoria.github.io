'use strict';

// The site works from a domain root, a project subdirectory or a local file.
(() => {
  const root = document.documentElement;
  const select = (selector, parent = document) => parent.querySelector(selector);
  const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const nav = select('#navigation');
  const filters = all('[data-filter]');
  const projects = all('.study');
  const disclosures = all('.study > details');
  const grids = all('.cards');
  const topic = select('#topic');
  const topicOptions = Array.from(topic.options);
  const scopeButtons = all('[data-scope]');
  const groupOf = project => project.hasAttribute('data-notebook') ? 'notebooks' : project.dataset.course === '214' ? 'molecular' : 'work';

  const links = all('a[href^="#"]:not([hidden])', nav);
  const sections = links.map(link => select(link.hash));
  let scheduled = false;
  function highlight() {
    const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 3;
    let current = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= Math.max(96, innerHeight * 0.28)) current = i;
    });
    if (atEnd) current = links.length - 1;
    links.forEach((link, index) => {
      if (current === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    scheduled = false;
  }
  function scheduleHighlight() {
    if (!scheduled) requestAnimationFrame(highlight);
    scheduled = true;
  }
  window.addEventListener('scroll', scheduleHighlight, {passive: true});
  window.addEventListener('resize', scheduleHighlight);
  new ResizeObserver(scheduleHighlight).observe(document.body);

  function filterStudies(kind, field = 'all') {
    const matchesKind = p => kind === 'all' || p.dataset.kind === kind;
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === kind)));
    const candidates = projects.filter(matchesKind);
    const available = new Set(candidates.flatMap(p => [p.dataset.field, p.dataset.course]));
    if (candidates.some(p => p.hasAttribute('data-notebook'))) available.add('notebooks');
    topic.replaceChildren(...topicOptions.filter(option => option.value === 'all' || available.has(option.value)));
    topic.value = field;
    for (const project of projects) {
      project.hidden = !matchesKind(project) || (field !== 'all' && project.dataset.field !== field && project.dataset.course !== field && !(field === 'notebooks' && project.hasAttribute('data-notebook')));
      if (project.hidden) select('details', project)?.removeAttribute('open');
    }
    for (const grid of grids) {
      grid.hidden = !select('.study:not([hidden])', grid);
    }
    sizeReadingArea();
    const shown = projects.filter(p => !p.hidden);
    select('#filter-status').textContent = shown.length === 1
      ? 'Showing ' + select('h3', shown[0]).textContent + '.'
      : 'Showing ' + shown.length + ' projects.';
  }
  function leaveStudyLink() {
    if (courseHash() || location.hash === '#notebooks' || projects.some(p => '#' + p.id === location.hash)) history.replaceState(null, '', '#projects');
  }
  filters.forEach(button => button.addEventListener('click', () => {
    leaveStudyLink();
    filterStudies(button.dataset.filter);
  }));
  topic.addEventListener('change', () => {
    leaveStudyLink();
    filterStudies(filters.find(button => button.getAttribute('aria-pressed') === 'true').dataset.filter, topic.value);
  });

  const notebookSkills = [
    ['Sensitivity analysis', 'Independent analyses', {
      tennis: 'I checked whether the backhand pattern held after excluding returns, moving the time window and increasing the pose score threshold.',
      erbb2: 'The models were refitted after excluding amplified tumors and again after removing the 80 samples tied at the highest DNA value.',
      p53: 'Removing two recurrent sites showed how much of the apparent enrichment came from R248 and R273.',
      pbmc: 'Four normalization choices and a leave-one-donor-out analysis tested the stability of the cell-type comparisons.'
    }],
    ['Data integration', 'Independent analyses', {
      tennis: 'I linked the video labels to scoreboard information and checked server identity against 79 independently charted rallies.',
      erbb2: 'Sample identifiers link DNA, RNA and protein measurements. Published quality flags identify the 77 tumors eligible for the second protein assay.',
      p53: 'Each mapped variant matches the reference amino acid at its position in the protein structure.'
    }],
    ['Model evaluation', 'Independent analysis', {
      erbb2: 'Repeated five-fold cross-validation compares DNA, RNA and combined models using identical held-out samples.'
    }],
    ['Statistical inference', 'Independent analyses', {
      erbb2: 'Resampling the same tumors across models quantifies uncertainty in the gain from adding a predictor.',
      p53: 'An exact distribution of contact counts accounts for the amino acids present at the DNA interface.',
      pbmc: 'Within-donor comparisons give each donor equal weight regardless of the number of cells sampled.'
    }],
    ['Pose estimation', 'Independent analysis', {
      tennis: 'I used RTMPose to measure wrist and ankle movement around each stroke, normalized by the apparent length of the player’s torso.'
    }],
    ['Structural biology', 'Independent analysis', {
      p53: 'A spatial index gives the shortest distance between each protein residue and DNA in two crystal structures.'
    }],
    ['Sparse matrices', 'Independent analysis', {
      pbmc: 'Sparse matrix multiplication aggregates RNA counts by donor, cell type and condition while preserving all 38,667,346 counts.'
    }]
  ];
  const molecularSkills = [
    ['Embeddings', 'BMDS 214 · Completed coursework', {
      esm: 'I compared mean and max pooling of amino acid vectors from a pretrained protein language model.',
      pathways: 'I used Node2Vec to place genes in a vector space based on their protein interaction neighborhoods.'
    }],
    ['Model evaluation', 'BMDS 214 · Completed coursework', {
      esm: 'I measured family separation in the original vector space. I also examined ROC curves for a separate set of ATP binding site predictions.'
    }],
    ['Statistical inference', 'BMDS 214 · Completed coursework', {
      ligands: 'I estimated how often a random draw of ligands would match the similarity of an observed protein pair.',
      pathways: 'I shuffled sample labels to assess enrichment and considered how the number of permutations limited the analysis.'
    }],
    ['Graph analysis', 'BMDS 214 · Completed coursework', {
      ligands: 'I built an undirected network that links proteins based on the chemical similarity of their ligands.',
      pathways: 'I compared genes with known disease genes using cosine similarity in the network embedding.'
    }],
    ['Dynamic programming', 'BMDS 214 · Completed coursework', {
      align: 'I used three scoring matrices and traced tied paths to recover distinct optimal alignments.'
    }],
    ['Python', 'BMDS 214 · Completed coursework', {
      esm: 'I used PyTorch to extract residue vectors from ESM-2.',
      ligands: 'I compared sets of molecular features with the Tanimoto coefficient.',
      pathways: 'I used matrix multiplication to calculate similarities between normalized vectors.',
      align: 'I used a stack to recover alternative alignments from the scoring matrices.'
    }]
  ];
  const priorSkills = [
    ['Study design', 'Completed coursework', {
      starr: 'I defined eligibility using the order of cancer diagnosis, autoimmune diagnosis and drug exposure.'
    }],
    ['Cohort construction', 'Completed coursework', {
      starr: 'I combined diagnosis and medication queries, then checked that prior metastasis was excluded consistently.'
    }],
    ['Critical appraisal', 'Completed coursework', {
      starr: 'I traced which coding choices and follow-up assumptions could make two cohort estimates differ.'
    }],
    ['Probabilistic modeling', 'Independent project', {
      kalshi: 'I compared normal and heavy-tailed distributions when estimating event probabilities at settlement.'
    }],
    ['Python', 'Independent project', {
      kalshi: 'I built a scanner that combines model estimates with market quotes, fees and liquidity checks.'
    }],
    ['Web development', 'Independent project', {
      pawssayhi: 'I built pet profiles, club discussions, private invitations and gathering RSVPs for Austin pet owners.'
    }],
    ['Preference matching', 'Independent project', {
      pawssayhi: 'PawsSayHi compares preferred areas, availability and walking pace to suggest compatible walking buddies.'
    }],
    ['Software engineering', 'Independent projects', {
      pawssayhi: 'I built tools for club organizers to plan gatherings and for members to manage their RSVPs.',
      kalshi: 'I separated ingestion, valuation and ranking, and recorded the reasons candidates failed each check.'
    }]
  ];
  const shortNames = {erbb2: 'HER2', p53: 'p53', pbmc: 'PBMC', tennis: 'Tennis', esm: 'ESM-2', ligands: 'Drugs', pathways: 'Genes', align: 'Align', calcium: 'Ca²⁺', starr: 'STARR', pawssayhi: 'Paws', kalshi: 'Kalshi'};
  const map = select('#map');
  const detail = select('#skill-detail');
  const element = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  let skills, mappedProjects, skillButtons;
  const selected = {notebooks: 0, molecular: 0, work: 0};
  let activeScope;
  function drawMap(scope) {
    if (map.closest('[hidden]')) return;
    activeScope = scope;
    skills = {notebooks: notebookSkills, molecular: molecularSkills, work: priorSkills}[scope];
    mappedProjects = projects.filter(project => groupOf(project) === scope);
    map.classList.toggle('four', mappedProjects.length === 4);
    scopeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.scope === scope)));
    select('#map-intro').textContent = scope === 'notebooks'
      ? 'Select a skill to see how I used it in biomedical and tennis analyses.'
      : scope === 'molecular'
      ? 'Select a skill to see how I used it in computational molecular biology.'
      : 'Select a skill to see how I used it in BMDS 215, PawsSayHi Austin and the Kalshi scanner.';
    map.replaceChildren();
    const head = element('div', '', 'map-row map-head');
    head.append(element('span', 'Skill'));
    mappedProjects.forEach(project => head.append(element('span', shortNames[project.id])));
    map.append(head);
    skillButtons = skills.map(([skill, , uses], index) => {
      const row = element('button', '', 'map-row');
      row.type = 'button';
      row.append(element('span', skill));
      const names = [];
      mappedProjects.forEach(project => {
        const used = Object.hasOwn(uses, project.id);
        if (used) names.push(shortNames[project.id]);
        const indicator = element('span', '', project.dataset.field + (used ? ' applies' : ''));
        indicator.setAttribute('aria-hidden', 'true');
        row.append(indicator);
      });
      row.setAttribute('aria-label', skill + ', used in ' + names.join(', '));
      row.setAttribute('aria-controls', 'skill-detail');
      row.addEventListener('click', () => selectSkill(index));
      map.append(row);
      return row;
    });

    selectSkill(selected[scope]);
  }
  scopeButtons.forEach(button => button.addEventListener('click', () => drawMap(button.dataset.scope)));

  // Native disclosures remain inline on compact layouts. In the three-column
  // view the open text is positioned under the row and needs its own space.
  const wideLayout = matchMedia('(min-width: 926px)');
  function sizeReadingArea() {
    for (const grid of grids) {
      const open = select('article:not([hidden]) details[open] .method', grid);
      const height = wideLayout.matches && open ? open.offsetHeight + 16 : 0;
      grid.style.setProperty('--reading-height', height + 'px');
    }
  }
  const reader = new ResizeObserver(sizeReadingArea);
  wideLayout.addEventListener('change', sizeReadingArea);
  disclosures.forEach(disclosure => {
    const project = disclosure.closest('.study');
    const summary = select('summary', disclosure);
    const method = select('.method', disclosure);
    const title = element('div', select('h3', project).textContent, 'method-title');
    const close = element('button', '', 'icon-button');
    close.type = 'button';
    close.setAttribute('aria-label', project.hasAttribute('data-notebook') ? 'Close notebook' : 'Close ' + summary.firstChild.textContent.toLowerCase());
    close.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#close"/></svg>';
    close.addEventListener('click', () => {
      disclosure.open = false;
      summary.focus({preventScroll: true});
      project.closest('.cards').scrollIntoView({block: 'start'});
    });
    title.append(close);
    method.prepend(title);
    reader.observe(method);
    disclosure.addEventListener('toggle', () => {
      if (disclosure.open) {
        for (const other of disclosures) {
          if (other !== disclosure) other.open = false;
        }
      }
      sizeReadingArea();
      if (disclosure.open && !project.hidden && project.hasAttribute('data-notebook')) {
        requestAnimationFrame(() => {
          if (disclosure.open) summary.scrollIntoView({block:'start',behavior:'instant'});
        });
        return;
      }
      if (disclosure.open && !project.hidden && document.activeElement === summary &&
          (!location.hash || location.hash !== '#' + project.id)) {
        const rect = summary.getBoundingClientRect();
        if (rect.bottom > innerHeight * .53 || rect.top < 82) {
          summary.scrollIntoView({block: 'start'});
        }
      }
    });
  });

  function selectSkill(index) {
    selected[activeScope] = index;
    skillButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
    const [skill, category, uses] = skills[index];
    detail.replaceChildren(element('p', category, 'field'), element('h3', skill));
    for (const project of mappedProjects) {
      if (!uses[project.id]) continue;
      const item = element('div', '', 'use-case ' + project.dataset.field);
      const link = element('a', select('h3', project).textContent);
      const page = select('.project-page', project);
      if (page) {
        link.href = page.href;
        item.append(link, element('p', uses[project.id]));
        detail.append(item);
        continue;
      }
      link.href = '#' + project.id;
      link.title = project.hasAttribute('data-notebook') ? 'Open notebook' : 'Open ' + select('summary', project).firstChild.textContent.toLowerCase();
      link.append(element('span', ', ' + link.title.toLowerCase(), 'sr-only'));
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (location.hash !== link.hash) history.pushState(null, '', link.hash);
        showMethod(project);
      });
      item.append(link, element('p', uses[project.id]));
      detail.append(item);
    }
  }
  drawMap('notebooks');
  function showMethod(project) {
    filterStudies(project.dataset.kind, project.dataset.field);
    const page = select('.project-page', project);
    if (page) {
      page.focus({preventScroll:true});
      project.scrollIntoView({block:'start'});
      return;
    }
    select('details', project).open = true;
    select('summary', project).focus({preventScroll: true});
    if (project.hasAttribute('data-notebook')) {
      requestAnimationFrame(() => select('summary', project).scrollIntoView({block:'start', behavior:'instant'}));
    } else select('#projects').scrollIntoView({block: 'start'});
  }
  const courseHash = () => /^#bmds(214|215)$/.exec(location.hash)?.[1];
  // Each course has an independent, keyboard-accessible description.
  const courseDialogs = all('.course-dialog');
  function openCourse(dialog) {
    if (dialog.open) return;
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  for (const button of all('.course-trigger')) {
    button.addEventListener('click', () => openCourse(document.getElementById(button.getAttribute('aria-controls'))));
  }
  for (const dialog of courseDialogs) {
    dialog.addEventListener('click', event => {
      if (event.target.closest('a')) {
        dialog.close();
        if (event.target.closest('a').hash === location.hash) locateStudy();
      } else if (event.target === dialog) {
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
      }
    });
    dialog.addEventListener('close', () => {
      if (location.hash === '#' + dialog.id) {
        history.replaceState(null, '', '#course-descriptions');
        select('#course-descriptions [aria-controls="' + dialog.id + '"]').focus({preventScroll:true});
      }
    });
  }
  function locateStudy() {
    const target = document.getElementById(location.hash.slice(1));
    for (const dialog of courseDialogs) {
      if (dialog.open && target !== dialog) dialog.close();
    }
    if (courseDialogs.includes(target)) {
      select('#course-descriptions').scrollIntoView({block:'center',behavior:'instant'});
      openCourse(target);
      return;
    }
    if (location.hash === '#notebooks') {
      filterStudies('personal', 'notebooks');
      disclosures.forEach(d => d.open = false);
      drawMap('notebooks');
      select('#projects').scrollIntoView({block:'start', behavior:'instant'});
      return;
    }
    const course = courseHash();
    if (course) {
      filterStudies('course', course);
      disclosures.forEach(d => d.open = false);
      drawMap(course === '214' ? 'molecular' : 'work');
      select('#projects').scrollIntoView({block:'start', behavior:'instant'});
      return;
    }
    const project = projects.find(p => '#' + p.id === location.hash);
    if (!project) return;
    showMethod(project);
  }
  window.addEventListener('hashchange', locateStudy);
  if (location.hash) locateStudy();
  window.addEventListener('load', () => { if (courseHash() || ['#notebooks','#erbb2','#p53','#pbmc','#tennis'].includes(location.hash)) locateStudy(); }, {once:true});
  highlight();
})();
