import { PrismaClient } from '@prisma/client';

export async function seedResumeTemplates(prisma: PrismaClient) {
  console.log('Seeding resume templates...');

  const templates = [
    // ── 1. 经典专业（单栏，使用 orderedSections） ──
    {
      code: 'classic',
      name: '经典专业',
      description: '传统单栏布局，线条分隔，适合正式场合和传统行业',
      layout: 'single-column',
      style: 'line',
      themeColor: '#1A1A2E',
      sortOrder: 1,
      htmlTemplate: `<div class="resume classic">
  <header class="header" data-section="basicInfo">
    <div class="header-main">
      {{#if basicInfo.avatar}}<img class="avatar" src="{{basicInfo.avatar}}" alt="头像" />{{/if}}
      <div class="header-text">
        <h1 class="name">{{basicInfo.name}}</h1>
        <p class="title">{{basicInfo.title}}</p>
      </div>
    </div>
    <div class="contact-row">
      {{#if basicInfo.phone}}<span class="contact-item"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>{{basicInfo.phone}}</span>{{/if}}
      {{#if basicInfo.email}}<span class="contact-item"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>{{basicInfo.email}}</span>{{/if}}
      {{#if basicInfo.city}}<span class="contact-item"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>{{basicInfo.city}}</span>{{/if}}
      {{#if basicInfo.github}}<span class="contact-item"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>{{basicInfo.github}}</span>{{/if}}
      {{#if basicInfo.blog}}<span class="contact-item"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>{{basicInfo.blog}}</span>{{/if}}
    </div>
  </header>

  {{#each orderedSections}}
  {{#eq key 'workExperiences'}}
  <section class="section" data-section="workExperiences">
    <h2 class="section-title">工作经历</h2>
    {{#each data}}
    <div class="entry" data-section="workExperiences" data-index="{{@index}}">
      <div class="entry-header">
        <div class="entry-left">
          <span class="company">{{company}}</span>
          <span class="sep">|</span>
          <span class="position">{{position}}</span>
        </div>
        <span class="date">{{startDate}} – {{endDate}}</span>
      </div>
      {{#if description}}<p class="entry-desc">{{{description}}}</p>{{/if}}
      {{#if highlights.length}}
      <ul class="entry-list">
        {{#each highlights}}<li>{{this}}</li>{{/each}}
      </ul>
      {{/if}}
    </div>
    {{/each}}
  </section>
  {{/eq}}

  {{#eq key 'projects'}}
  <section class="section" data-section="projects">
    <h2 class="section-title">项目经历</h2>
    {{#each data}}
    <div class="entry" data-section="projects" data-index="{{@index}}">
      <div class="entry-header">
        <div class="entry-left">
          <span class="company">{{name}}</span>
          {{#if role}}<span class="sep">|</span><span class="position">{{role}}</span>{{/if}}
        </div>
        <span class="date">{{startDate}} – {{endDate}}</span>
      </div>
      {{#if description}}<p class="entry-desc">{{{description}}}</p>{{/if}}
      {{#if techStack}}<div class="tech-stack">技术栈：{{techStack}}</div>{{/if}}
      {{#if highlights.length}}
      <ul class="entry-list">
        {{#each highlights}}<li>{{this}}</li>{{/each}}
      </ul>
      {{/if}}
    </div>
    {{/each}}
  </section>
  {{/eq}}

  {{#eq key 'educations'}}
  <section class="section" data-section="educations">
    <h2 class="section-title">教育背景</h2>
    {{#each data}}
    <div class="entry" data-section="educations" data-index="{{@index}}">
      <div class="entry-header">
        <div class="entry-left">
          <span class="company">{{school}}</span>
          <span class="sep">|</span>
          <span class="position">{{degree}} · {{major}}</span>
        </div>
        <span class="date">{{startDate}} – {{endDate}}</span>
      </div>
    </div>
    {{/each}}
  </section>
  {{/eq}}

  {{#eq key 'skills'}}
  <section class="section" data-section="skills">
    <h2 class="section-title">专业技能</h2>
    <div class="skills-grid">
      {{#each data}}
      <div class="skill-row" data-section="skills" data-index="{{@index}}">
        <span class="skill-label">{{level}}</span>
        <span class="skill-values">{{#each items}}{{this}}{{#unless @last}}、{{/unless}}{{/each}}</span>
      </div>
      {{/each}}
    </div>
  </section>
  {{/eq}}

  {{#eq key 'certifications'}}
  <section class="section" data-section="certifications">
    <h2 class="section-title">证书资质</h2>
    {{#each data}}
    <div class="cert-item" data-section="certifications" data-index="{{@index}}">
      <span class="cert-name">{{name}}</span>
      {{#if issuer}}<span class="cert-issuer">{{issuer}}</span>{{/if}}
      {{#if date}}<span class="cert-date">{{date}}</span>{{/if}}
    </div>
    {{/each}}
  </section>
  {{/eq}}

  {{#eq key 'customSections'}}
  <section class="section" data-section="customSections">
    <h2 class="section-title">其他</h2>
    {{#each data}}
    <div class="entry" data-section="customSections" data-index="{{@index}}">
      {{#if title}}<div class="entry-header"><span class="company">{{title}}</span></div>{{/if}}
    </div>
    {{/each}}
  </section>
  {{/eq}}
  {{/each}}
</div>`,
      cssTemplate: `:root { --theme-color: #1A1A2E; --avatar-position: left; --header-direction: row; --entry-title-align: left; --page-margin: 12mm; --font-size: 12px; }
.resume.classic {
  width: 595px;
  min-height: 842px;
  margin: 0 auto;
  padding: var(--page-margin);
  font-family: -apple-system, "PingFang SC", "Microsoft YaHei", "Helvetica Neue", sans-serif;
  font-size: var(--font-size);
  color: #2D3436;
  line-height: 1.6;
  box-sizing: border-box;
}

/* Header */
.header { margin-bottom: 28px; padding-bottom: 20px; border-bottom: 2.5px solid var(--theme-color); }
.header-main { display: flex; flex-direction: var(--header-direction); align-items: center; gap: 16px; margin-bottom: 14px; }
.avatar { width: 56px; height: 56px; border-radius: 50%; object-fit: cover; border: 2px solid var(--theme-color); flex-shrink: 0; order: var(--avatar-position, 0); }
.header-text { flex: 1; }
.name { font-size: 28px; font-weight: 700; color: var(--theme-color); margin: 0 0 4px; letter-spacing: 1px; }
.title { font-size: 15px; color: #636E72; margin: 0; font-weight: 400; }
.contact-row { display: flex; flex-wrap: wrap; gap: 14px; }
.contact-item { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: #636E72; }
.contact-item svg { flex-shrink: 0; color: var(--theme-color); opacity: 0.6; }

/* Sections */
.section { margin-bottom: 22px; }
.section-title {
  font-size: 14px; font-weight: 700; color: var(--theme-color);
  text-transform: uppercase; letter-spacing: 2px;
  border-bottom: 1.5px solid var(--theme-color); padding-bottom: 6px; margin-bottom: 14px;
}

/* Entries */
.entry { margin-bottom: 16px; }
.entry-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; }
.entry-left { display: flex; align-items: baseline; gap: 6px; text-align: var(--entry-title-align); }
.company { font-size: 15px; font-weight: 600; color: #2D3436; }
.sep { color: #B2BEC3; font-size: 13px; }
.position { font-size: 14px; color: #636E72; }
.date { font-size: 12px; color: #B2BEC3; white-space: nowrap; }
.entry-desc { font-size: 13px; color: #636E72; margin: 4px 0; }
.tech-stack { font-size: 12px; color: var(--theme-color); margin: 4px 0; opacity: 0.8; }
.entry-list { padding-left: 16px; margin: 6px 0 0; }
.entry-list li { font-size: 13px; color: #2D3436; margin-bottom: 3px; line-height: 1.55; }

/* Skills */
.skills-grid { display: flex; flex-direction: column; gap: 6px; }
.skill-row { display: flex; align-items: baseline; gap: 8px; font-size: 13px; }
.skill-label { font-weight: 600; color: var(--theme-color); min-width: 70px; }
.skill-values { color: #2D3436; }

/* Certifications */
.cert-item { display: flex; align-items: baseline; gap: 8px; font-size: 13px; margin-bottom: 4px; }
.cert-name { font-weight: 600; color: #2D3436; }
.cert-issuer { color: #636E72; }
.cert-date { color: #B2BEC3; font-size: 12px; }`,
    },

    // ── 2. 现代双栏（参考简历样式.png，使用 orderedSections） ──
    {
      code: 'modern',
      name: '现代双栏',
      description: '左侧深色边栏展示基本信息和技能，右侧白色内容区，现代感强',
      layout: 'sidebar',
      style: 'block',
      themeColor: '#2C3E50',
      sortOrder: 2,
      htmlTemplate: `<div class="resume modern">
  <aside class="sidebar">
    <div class="avatar-area" data-section="basicInfo">
      {{#if basicInfo.avatar}}<img class="avatar" src="{{basicInfo.avatar}}" alt="头像" />{{/if}}
      <h1 class="name">{{basicInfo.name}}</h1>
      <p class="title">{{basicInfo.title}}</p>
    </div>

    <div class="sidebar-section">
      <h3 class="sidebar-title">联系方式</h3>
      <div class="contact-list">
        {{#if basicInfo.phone}}<div class="contact-item"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg><span>{{basicInfo.phone}}</span></div>{{/if}}
        {{#if basicInfo.email}}<div class="contact-item"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg><span>{{basicInfo.email}}</span></div>{{/if}}
        {{#if basicInfo.city}}<div class="contact-item"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg><span>{{basicInfo.city}}</span></div>{{/if}}
        {{#if basicInfo.github}}<div class="contact-item"><svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg><span>{{basicInfo.github}}</span></div>{{/if}}
        {{#if basicInfo.blog}}<div class="contact-item"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg><span>{{basicInfo.blog}}</span></div>{{/if}}
      </div>
    </div>

    {{#each orderedSections}}
    {{#eq key 'skills'}}
    <div class="sidebar-section" data-section="skills">
      <h3 class="sidebar-title">专业技能</h3>
      {{#each data}}
      <div class="skill-group" data-section="skills" data-index="{{@index}}">
        <div class="skill-level">{{level}}</div>
        <div class="skill-tags">{{#each items}}<span class="tag">{{this}}</span>{{/each}}</div>
      </div>
      {{/each}}
    </div>
    {{/eq}}

    {{#eq key 'educations'}}
    <div class="sidebar-section" data-section="educations">
      <h3 class="sidebar-title">教育背景</h3>
      {{#each data}}
      <div class="edu-item" data-section="educations" data-index="{{@index}}">
        <div class="edu-school">{{school}}</div>
        <div class="edu-detail">{{degree}} · {{major}}</div>
        <div class="edu-date">{{startDate}} – {{endDate}}</div>
      </div>
      {{/each}}
    </div>
    {{/eq}}

    {{#eq key 'certifications'}}
    <div class="sidebar-section" data-section="certifications">
      <h3 class="sidebar-title">证书资质</h3>
      {{#each data}}
      <div class="cert-item" data-section="certifications" data-index="{{@index}}">
        <div class="cert-name">{{name}}</div>
        {{#if issuer}}<div class="cert-issuer">{{issuer}} · {{date}}</div>{{/if}}
      </div>
      {{/each}}
    </div>
    {{/eq}}
    {{/each}}
  </aside>

  <main class="main">
    {{#each orderedSections}}
    {{#eq key 'workExperiences'}}
    <section data-section="workExperiences">
      <h2 class="main-title">工作经历</h2>
      {{#each data}}
      <div class="exp-item" data-section="workExperiences" data-index="{{@index}}">
        <div class="exp-header">
          <div>
            <span class="exp-company">{{company}}</span>
            <span class="exp-position">{{position}}</span>
          </div>
          <span class="exp-date">{{startDate}} – {{endDate}}</span>
        </div>
        {{#if description}}<p class="exp-desc">{{{description}}}</p>{{/if}}
        {{#if highlights.length}}
        <ul class="exp-list">{{#each highlights}}<li>{{this}}</li>{{/each}}</ul>
        {{/if}}
      </div>
      {{/each}}
    </section>
    {{/eq}}

    {{#eq key 'projects'}}
    <section data-section="projects">
      <h2 class="main-title">项目经历</h2>
      {{#each data}}
      <div class="exp-item" data-section="projects" data-index="{{@index}}">
        <div class="exp-header">
          <div>
            <span class="exp-company">{{name}}</span>
            {{#if role}}<span class="exp-position">{{role}}</span>{{/if}}
          </div>
          <span class="exp-date">{{startDate}} – {{endDate}}</span>
        </div>
        {{#if description}}<p class="exp-desc">{{{description}}}</p>{{/if}}
        {{#if techStack}}<div class="tech-stack">技术栈：{{techStack}}</div>{{/if}}
        {{#if highlights.length}}
        <ul class="exp-list">{{#each highlights}}<li>{{this}}</li>{{/each}}</ul>
        {{/if}}
      </div>
      {{/each}}
    </section>
    {{/eq}}

    {{#eq key 'customSections'}}
    <section data-section="customSections">
      <h2 class="main-title">其他</h2>
      {{#each data}}
      <div class="exp-item" data-section="customSections" data-index="{{@index}}">
        {{#if title}}<div class="exp-header"><span class="exp-company">{{title}}</span></div>{{/if}}
      </div>
      {{/each}}
    </section>
    {{/eq}}
    {{/each}}
  </main>
</div>`,
      cssTemplate: `:root { --theme-color: #2C3E50; --avatar-position: left; --header-direction: row; --entry-title-align: left; --page-margin: 12mm; --font-size: 12px; }
.resume.modern {
  display: flex;
  width: 595px;
  min-height: 842px;
  font-family: -apple-system, "PingFang SC", "Microsoft YaHei", "Helvetica Neue", sans-serif;
  font-size: var(--font-size);
  color: #2D3436;
  line-height: 1.55;
  box-sizing: border-box;
}

/* Sidebar */
.sidebar {
  width: 200px;
  background: var(--theme-color);
  color: #ECF0F1;
  padding: var(--page-margin);
  padding-right: 20px;
  flex-shrink: 0;
}
.avatar-area { text-align: center; margin-bottom: 24px; }
.avatar { width: 72px; height: 72px; border-radius: 50%; object-fit: cover; border: 3px solid rgba(255,255,255,0.2); margin-bottom: 10px; }
.name { font-size: 20px; font-weight: 700; margin: 0 0 4px; color: #fff; }
.title { font-size: 12px; opacity: 0.7; margin: 0; font-weight: 400; }

.sidebar-section { margin-bottom: 22px; }
.sidebar-title {
  font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px;
  border-bottom: 1px solid rgba(255,255,255,0.2); padding-bottom: 6px; margin-bottom: 10px; color: rgba(255,255,255,0.85);
}
.contact-list { display: flex; flex-direction: column; gap: 7px; }
.contact-item { display: flex; align-items: center; gap: 6px; font-size: 11px; word-break: break-all; }
.contact-item svg { flex-shrink: 0; opacity: 0.6; }

.skill-group { margin-bottom: 10px; }
.skill-level { font-size: 11px; opacity: 0.65; margin-bottom: 4px; font-weight: 500; }
.skill-tags { display: flex; flex-wrap: wrap; gap: 4px; }
.tag { display: inline-block; background: rgba(255,255,255,0.12); padding: 2px 7px; border-radius: 3px; font-size: 10px; }

.edu-item { margin-bottom: 10px; }
.edu-school { font-size: 12px; font-weight: 600; color: #fff; }
.edu-detail { font-size: 11px; opacity: 0.75; }
.edu-date { font-size: 10px; opacity: 0.5; }

.cert-item { margin-bottom: 6px; }
.cert-name { font-size: 11px; font-weight: 600; color: #fff; }
.cert-issuer { font-size: 10px; opacity: 0.6; }

/* Main */
.main { flex: 1; padding: var(--page-margin); }
.main-title {
  font-size: 14px; font-weight: 700; color: var(--theme-color);
  border-bottom: 2px solid var(--theme-color); padding-bottom: 6px; margin-bottom: 16px;
  text-transform: uppercase; letter-spacing: 1.5px;
}
.exp-item { margin-bottom: 18px; }
.exp-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; }
.exp-company { font-size: 15px; font-weight: 600; color: #2D3436; }
.exp-position { font-size: 13px; color: #636E72; margin-left: 8px; }
.exp-date { font-size: 12px; color: #B2BEC3; white-space: nowrap; }
.exp-desc { font-size: 13px; color: #636E72; margin: 4px 0; }
.tech-stack { font-size: 12px; color: var(--theme-color); margin: 4px 0; opacity: 0.75; }
.exp-list { padding-left: 16px; margin: 6px 0 0; }
.exp-list li { font-size: 13px; color: #2D3436; margin-bottom: 3px; line-height: 1.55; }`,
    },

    // ── 3. 极简（使用 orderedSections） ──
    {
      code: 'minimal',
      name: '极简留白',
      description: '大留白纯文字排版，极简风格，适合设计/创意岗位',
      layout: 'single-column',
      style: 'line',
      themeColor: '#222222',
      sortOrder: 3,
      htmlTemplate: `<div class="resume minimal">
  <header data-section="basicInfo">
    <div class="header-top">
      <h1 class="name">{{basicInfo.name}}</h1>
      <p class="title">{{basicInfo.title}}</p>
    </div>
    <div class="contact-line">
      {{#if basicInfo.email}}{{basicInfo.email}}{{/if}}
      {{#if basicInfo.phone}} · {{basicInfo.phone}}{{/if}}
      {{#if basicInfo.city}} · {{basicInfo.city}}{{/if}}
      {{#if basicInfo.github}} · {{basicInfo.github}}{{/if}}
      {{#if basicInfo.blog}} · {{basicInfo.blog}}{{/if}}
    </div>
    <div class="divider"></div>
  </header>

  {{#each orderedSections}}
  {{#eq key 'workExperiences'}}
  <section data-section="workExperiences">
    <h2 class="section-title">Experience</h2>
    {{#each data}}
    <article class="entry" data-section="workExperiences" data-index="{{@index}}">
      <div class="entry-row">
        <strong>{{position}}</strong>
        <span class="muted">{{startDate}} – {{endDate}}</span>
      </div>
      <div class="entry-sub">{{company}}</div>
      {{#if highlights.length}}
      <ul class="entry-list">
        {{#each highlights}}<li>{{this}}</li>{{/each}}
      </ul>
      {{/if}}
    </article>
    {{/each}}
  </section>
  {{/eq}}

  {{#eq key 'projects'}}
  <section data-section="projects">
    <h2 class="section-title">Projects</h2>
    {{#each data}}
    <article class="entry" data-section="projects" data-index="{{@index}}">
      <div class="entry-row">
        <strong>{{name}}</strong>
        <span class="muted">{{startDate}} – {{endDate}}</span>
      </div>
      {{#if role}}<div class="entry-sub">{{role}}</div>{{/if}}
      {{#if description}}<p class="entry-desc">{{{description}}}</p>{{/if}}
      {{#if techStack}}<div class="tech-stack">{{techStack}}</div>{{/if}}
    </article>
    {{/each}}
  </section>
  {{/eq}}

  {{#eq key 'educations'}}
  <section data-section="educations">
    <h2 class="section-title">Education</h2>
    {{#each data}}
    <article class="entry" data-section="educations" data-index="{{@index}}">
      <div class="entry-row">
        <strong>{{degree}} · {{major}}</strong>
        <span class="muted">{{startDate}} – {{endDate}}</span>
      </div>
      <div class="entry-sub">{{school}}</div>
    </article>
    {{/each}}
  </section>
  {{/eq}}

  {{#eq key 'skills'}}
  <section data-section="skills">
    <h2 class="section-title">Skills</h2>
    <div class="skills-block">
      {{#each data}}
      <div class="skill-line" data-section="skills" data-index="{{@index}}">
        <span class="skill-cat">{{level}}</span>
        <span class="skill-vals">{{#each items}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}</span>
      </div>
      {{/each}}
    </div>
  </section>
  {{/eq}}

  {{#eq key 'certifications'}}
  <section data-section="certifications">
    <h2 class="section-title">Certifications</h2>
    {{#each data}}
    <div class="cert-line" data-section="certifications" data-index="{{@index}}">
      <span>{{name}}</span>{{#if issuer}}<span class="muted"> — {{issuer}}</span>{{/if}}
    </div>
    {{/each}}
  </section>
  {{/eq}}
  {{/each}}
</div>`,
      cssTemplate: `:root { --theme-color: #222222; --avatar-position: left; --header-direction: row; --entry-title-align: left; --page-margin: 12mm; --font-size: 12px; }
.resume.minimal {
  width: 595px;
  min-height: 842px;
  margin: 0 auto;
  padding: var(--page-margin);
  font-family: "Helvetica Neue", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: var(--font-size);
  color: #222;
  line-height: 1.5;
  box-sizing: border-box;
}

/* Header */
.header-top { margin-bottom: 4px; }
.name { font-size: 32px; font-weight: 300; letter-spacing: 3px; margin: 0; color: var(--theme-color); }
.title { font-size: 14px; font-weight: 300; color: #888; margin: 6px 0 14px; letter-spacing: 1px; }
.contact-line { font-size: 12px; color: #999; margin-bottom: 20px; }
.divider { height: 1px; background: var(--theme-color); margin-bottom: 28px; }

/* Sections */
section { margin-bottom: 28px; }
.section-title {
  font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 3px;
  color: var(--theme-color); margin-bottom: 14px;
}

/* Entries */
.entry { margin-bottom: 18px; }
.entry-row { display: flex; justify-content: space-between; align-items: baseline; }
.entry-row strong { font-size: 14px; font-weight: 500; }
.muted { font-size: 12px; color: #aaa; }
.entry-sub { font-size: 13px; color: #666; margin-top: 2px; }
.entry-desc { font-size: 13px; color: #555; margin: 4px 0; font-weight: 300; }
.tech-stack { font-size: 12px; color: #888; margin-top: 2px; }
.entry-list { padding-left: 14px; margin: 6px 0 0; }
.entry-list li { font-size: 13px; color: #444; margin-bottom: 3px; line-height: 1.5; font-weight: 300; }

/* Skills */
.skills-block { display: flex; flex-direction: column; gap: 5px; }
.skill-line { font-size: 13px; display: flex; gap: 8px; }
.skill-cat { font-weight: 500; min-width: 60px; color: var(--theme-color); }
.skill-vals { color: #444; font-weight: 300; }

/* Certifications */
.cert-line { font-size: 13px; margin-bottom: 3px; }`,
    },
  ];

  for (const tpl of templates) {
    await prisma.resumeTemplate.upsert({
      where: { code: tpl.code },
      update: {
        name: tpl.name,
        description: tpl.description,
        htmlTemplate: tpl.htmlTemplate,
        cssTemplate: tpl.cssTemplate,
        layout: tpl.layout,
        style: tpl.style,
        themeColor: tpl.themeColor,
        sortOrder: tpl.sortOrder,
      },
      create: tpl,
    });
    console.log(`  Upserted: ${tpl.code}`);
  }

  console.log('Resume template seed complete!');
}
