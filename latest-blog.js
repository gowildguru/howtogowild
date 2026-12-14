(() => {
  'use strict';
  const grid = document.getElementById('latestBlogPosts');
  const status = document.getElementById('latestBlogStatus');
  if (!grid || !status) return;
  const showAll = grid.dataset.showAll === 'true';

  const dateFormat = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });

  // Resolve against the homepage so subdirectory-hosted GitHub Pages also works.
  function safeUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const url = new URL(value, document.baseURI);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
    } catch { return null; }
  }

  function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function card(post, headingTag = 'h3') {
    const article = element('article', 'latest-blog-card');
    const link = element('a', 'latest-blog-link');
    link.href = safeUrl(post.url);
    const imageUrl = safeUrl(post.image);
    if (imageUrl) {
      const image = element('img', 'latest-blog-image');
      image.src = imageUrl;
      image.alt = typeof post.imageAlt === 'string' ? post.imageAlt : '';
      image.loading = 'lazy';
      image.decoding = 'async';
      image.addEventListener('error', () => image.remove(), { once: true });
      link.append(image);
    }
    const body = element('div', 'latest-blog-body');
    const meta = element('div', 'latest-blog-meta');
    if (typeof post.category === 'string' && post.category.trim()) {
      meta.append(element('span', 'latest-blog-category', post.category));
    }
    const date = element('time', 'latest-blog-date', dateFormat.format(new Date(`${post.date}T00:00:00Z`)));
    date.dateTime = post.date;
    meta.append(date);
    body.append(meta, element(headingTag, 'latest-blog-title', post.title));
    if (typeof post.excerpt === 'string' && post.excerpt.trim()) {
      body.append(element('p', 'latest-blog-excerpt', post.excerpt));
    }
    const readLabel = showAll
      ? element('span', 'latest-blog-read button button-outline', 'Read more')
      : element('span', 'latest-blog-read', 'Read story →');
    body.append(readLabel);
    link.append(body);
    article.append(link);
    return article;
  }

  function showBlogPosts(posts) {
    const controls = document.getElementById('blogControls');
    const categoryFilter = document.getElementById('blogCategory');
    const groupToggle = document.getElementById('blogGroupByCategory');
    const filterStatus = document.getElementById('blogFilterStatus');

    if (!controls || !categoryFilter || !groupToggle || !filterStatus || !posts.length) {
      grid.replaceChildren(...posts.map(post => card(post, 'h2')));
      return;
    }

    const postsByCategory = new Map();
    for (const post of posts) {
      const category = (typeof post.category === 'string' && post.category.trim()) || 'Uncategorized';
      if (!postsByCategory.has(category)) postsByCategory.set(category, []);
      postsByCategory.get(category).push(post);
    }
    const categories = [...postsByCategory.keys()].sort((a, b) => a.localeCompare(b));
    for (const category of categories) {
      const option = element('option', '', category);
      option.value = category;
      categoryFilter.append(option);
    }

    function categorySection(category) {
      const section = element('section', 'blog-category-section');
      const heading = element('h2', 'blog-category-heading', category);
      const categoryGrid = element('div', 'latest-blog-grid');
      categoryGrid.append(...postsByCategory.get(category).map(post => card(post)));
      section.append(heading, categoryGrid);
      return section;
    }

    function render(announce = false) {
      const selected = categoryFilter.value;
      const visiblePosts = postsByCategory.get(selected) ?? posts;
      grid.classList.toggle('blog-category-groups', groupToggle.checked);
      if (groupToggle.checked) {
        const visibleCategories = selected ? [selected] : categories;
        grid.replaceChildren(...visibleCategories.map(categorySection));
      } else {
        grid.replaceChildren(...visiblePosts.map(post => card(post, 'h2')));
      }
      if (announce) {
        const count = visiblePosts.length;
        const category = selected ? ` in ${selected}` : '';
        const layout = groupToggle.checked ? ' Grouped by category.' : ' Newest first.';
        filterStatus.textContent = `${count} ${count === 1 ? 'post' : 'posts'}${category}.${layout}`;
      }
    }

    categoryFilter.addEventListener('change', () => render(true));
    groupToggle.addEventListener('change', () => render(true));
    render();
    controls.hidden = false;
  }

  async function loadPosts() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(new URL('blog/posts.json', document.baseURI), {
        cache: 'no-cache', signal: controller.signal
      });
      if (!response.ok) throw new Error('Post list unavailable');
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error('Expected a post list');
      const publicationNow = Date.now();
      const publicationCutoff = new Date(publicationNow).toISOString().slice(0, 10);
      const sortedPosts = data.filter(post => post && post.published !== false &&
        (post.publishAt == null || (typeof post.publishAt === 'string' &&
          Number.isFinite(Date.parse(post.publishAt)) && Date.parse(post.publishAt) <= publicationNow)) &&
        typeof post.title === 'string' && post.title.trim() &&
        validDate(post.date) && post.date <= publicationCutoff && safeUrl(post.url))
        .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
      const posts = showAll ? sortedPosts : sortedPosts.slice(0, 4);
      if (showAll) {
        showBlogPosts(posts);
      } else {
        grid.replaceChildren(...posts.map(post => card(post)));
      }
      status.textContent = posts.length ? '' : 'Posts coming soon. Check back for GoWild! tips and community stories.';
      status.hidden = posts.length > 0;
    } catch {
      status.textContent = 'The latest posts couldn’t load. Please try again later.';
      status.hidden = false;
    } finally {
      clearTimeout(timeout);
      grid.setAttribute('aria-busy', 'false');
    }
  }
  loadPosts();
})();
