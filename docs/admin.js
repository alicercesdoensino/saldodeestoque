/* Estoque Alicerces · identidade visual herdada do CRM Alicerces (v1.36) */
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');
:root{--teal:#50B0A7;--teal-dark:#28766f;--orange:#F38932;--bg:#F4EFE8;--ink:#263b38;--muted:#75837d;--border:#e7e7df;--white:#fff;--soft:#eaf5f2;--radius:16px;--shadow:0 5px 25px #263b3805}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px 'DM Sans',Arial,sans-serif}button,input,select,textarea{font:inherit}button,a,input,select,textarea{outline-offset:4px}button{cursor:pointer}a{color:inherit;text-decoration:none}button{border:0}h1,h2,h3,h4,p{margin:0}h1,h2,h3,.brand{font-family:Manrope,Arial,sans-serif}h1{font-size:30px;letter-spacing:-1px;font-weight:800}h2{font-size:18px;letter-spacing:-.4px}h3{font-size:15px}small{font-size:11px}svg{display:block}.sidebar{position:fixed;inset:0 auto 0 0;width:236px;background:#fffdf9;padding:35px 22px 24px;border-right:1px solid #e4e3d9;z-index:20;display:flex;flex-direction:column}.brand{display:flex;align-items:center;gap:10px;font-size:29px;font-weight:800;letter-spacing:-1.3px;color:var(--teal-dark)}.brand-mark{width:39px;height:43px;display:grid;place-items:center;background:var(--teal);color:white;border-radius:13px 13px 3px 13px;font-size:40px;line-height:1}.brand small{display:block;letter-spacing:2.2px;font-size:8px;margin-top:3px;color:var(--muted);font-weight:700}.workspace-label{font-size:9px;letter-spacing:1.5px;color:#a0a69c;margin:45px 8px 18px;font-weight:700}nav{display:grid;gap:5px}.nav-link{display:flex;align-items:center;gap:12px;padding:13px 14px;border-radius:10px;color:#737e75;font-weight:500}.nav-link svg{width:19px;height:19px}.nav-link:hover{background:#f5f6ef}.nav-link.active{background:var(--soft);color:var(--teal-dark);font-weight:700}.nav-link .count{margin-left:auto;background:#f8e9db;color:#b5692e;border-radius:6px;padding:2px 6px;font-size:10px}.sidebar-bottom{margin-top:auto;padding-top:35px}.demo-chip{display:flex;align-items:center;gap:6px;font-size:10px;color:var(--teal-dark)}.demo-chip span{width:6px;height:6px;background:var(--teal);border-radius:50%}.sidebar-bottom>p{font-size:13px;color:#899184;line-height:1.6;margin:17px 0 25px}.profile{display:flex;align-items:center;gap:10px;border-top:1px solid var(--border);padding-top:20px;font-size:12px;font-weight:600}.profile small{display:block;color:var(--muted);font-weight:400;margin-top:4px}.avatar{display:inline-grid;place-items:center;background:#dfefea;color:var(--teal-dark);width:37px;height:37px;border-radius:50%;font-size:12px;font-weight:700;flex-shrink:0}.avatar.small{width:30px;height:30px;font-size:10px}.shell{margin-left:236px}.topbar{height:78px;border-bottom:1px solid #e4e1d9;background:#f9f6f0;display:flex;align-items:center;justify-content:space-between;padding:0 38px;font-size:12px;color:var(--muted)}.top-actions{display:flex;align-items:center;gap:23px}.global-search{display:flex;align-items:center;gap:9px}.global-search span{font-size:24px}.global-search input{border:0;background:transparent;width:160px;padding:8px;color:var(--ink);font-size:12px}.date-label{font-size:11px;border-left:1px solid #e0dfd5;padding-left:20px}main{padding:34px 38px 32px;min-height:calc(100vh - 128px)}.page-heading{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:28px}.eyebrow{color:var(--teal-dark);font-size:10px;letter-spacing:1.7px;font-weight:700;margin-bottom:10px}.subtitle{color:var(--muted);font-size:13px;margin-top:9px;line-height:1.6}.heading-actions{display:flex;gap:8px;align-items:center}.button{background:var(--teal);color:white;padding:11px 16px;border-radius:8px;font-size:12px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:7px}.button:hover{background:#429d94}.button.secondary{background:white;border:1px solid #dcded4;color:#59685e}.button.secondary:hover{background:#f4f7f1}.button.orange{background:var(--orange)}.button.danger{background:#fbe9e5;color:#a53d35}.button.text{background:transparent;color:var(--teal-dark);padding:4px 0}.button:disabled{opacity:.5;cursor:not-allowed}.icon-button{width:32px;height:32px;background:transparent;color:var(--muted);border-radius:8px;font-size:20px}.icon-button:hover{background:var(--bg)}.menu-button{display:none}.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin-bottom:25px}.stat{background:white;border:1px solid var(--border);border-radius:var(--radius);padding:21px 22px;box-shadow:var(--shadow)}.stat-top{display:flex;justify-content:space-between;align-items:center;color:var(--muted);font-size:12px}.stat-icon{background:var(--soft);color:var(--teal-dark);padding:8px;border-radius:9px}.stat-icon svg{width:17px;height:17px}.stat:nth-child(2) .stat-icon,.stat:nth-child(4) .stat-icon{background:#fff0e3;color:#cd7837}.stat-value{font:800 31px Manrope,Arial;margin:14px 0 8px;letter-spacing:-1px}.stat-note{font-size:10px;color:var(--muted)}.stat-note strong{color:var(--teal-dark);font-weight:600}.dashboard-grid{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(280px,1fr);gap:23px}.panel{background:white;border:1px solid var(--border);border-radius:var(--radius);padding:24px;box-shadow:var(--shadow);min-width:0}.panel-head{display:flex;align-items:center;justify-content:space-between;gap:15px;margin-bottom:23px}.panel-head small{color:var(--muted)}.pill{display:inline-flex;align-items:center;gap:5px;padding:5px 8px;border-radius:6px;font-size:10px;font-weight:600;background:#f0f2eb;color:#6d796a;white-space:nowrap}.pill.teal{background:var(--soft);color:var(--teal-dark)}.pill.orange{background:#fff0e3;color:#b86e30}.pill.red{background:#fbe8e5;color:#ac5147}.pill.purple{background:#efeaf8;color:#8872a6}.funnel{display:grid;gap:18px}.funnel-row{display:grid;grid-template-columns:160px 1fr 24px;gap:12px;align-items:center;font-size:11px}.bar-track{height:12px;border-radius:4px;background:#f5f6f0;overflow:hidden}.bar-fill{height:100%;background:var(--teal);border-radius:4px}.funnel-row:nth-child(2) .bar-fill{background:#79c1b8}.funnel-row:nth-child(3) .bar-fill{background:#a7d5ca}.funnel-row:nth-child(4) .bar-fill{background:var(--orange)}.panel-foot{margin-top:24px;border-top:1px solid #eee;padding-top:16px;display:flex;justify-content:space-between;font-size:11px;color:var(--muted)}.agenda-item{display:flex;align-items:flex-start;gap:13px;padding:14px 0;border-bottom:1px solid #f0f0e9}.agenda-item:last-child{border:0}.time{min-width:40px;color:var(--muted);font-size:11px;margin-top:3px}.event-line{width:3px;align-self:stretch;background:var(--teal);border-radius:3px}.agenda-item:nth-child(odd) .event-line{background:var(--orange)}.agenda-item h3{font-size:12px;margin-bottom:6px}.agenda-item p{font-size:11px;color:var(--muted)}.agenda-item .pill{margin-top:7px}.reminder{display:flex;align-items:center;gap:14px;padding:16px;background:#fbf3e8;border-radius:10px;margin-top:20px}.reminder svg{width:24px;height:24px;color:#c88b45;flex-shrink:0}.reminder p{font-size:11px;line-height:1.7;color:#987642}.table-wrap{overflow:auto}table{border-collapse:collapse;width:100%;font-size:12px;text-align:left}th{color:#959c8f;font-size:9px;letter-spacing:1px;font-weight:600;background:#fafbf7;padding:13px 12px;white-space:nowrap}td{padding:16px 12px;border-bottom:1px solid #eee;vertical-align:middle}tr:last-child td{border:0}td .secondary-text{display:block;color:var(--muted);font-size:10px;margin-top:5px}.school-cell{display:flex;gap:11px;align-items:center}.school-icon{width:33px;height:33px;display:grid;place-items:center;background:#f1f6ee;border-radius:9px;color:var(--teal-dark);font-size:11px;font-weight:700;flex-shrink:0}.school-link{background:none;padding:0;text-align:left;color:var(--ink);font-size:12px;font-weight:600}.school-link:hover{color:var(--teal-dark);text-decoration:underline}.toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:22px}.toolbar input,.toolbar select{padding:10px 12px;border:1px solid #dedfd4;border-radius:8px;background:#fffcf7;color:var(--ink);font-size:12px}.toolbar input{min-width:220px}.toolbar .spacer{flex:1}.segmented{display:flex;background:#e8e8df;border-radius:8px;padding:3px;gap:3px}.segmented button{background:transparent;padding:8px 13px;color:#7b8477;border-radius:6px;font-size:11px}.segmented button.active{background:white;color:var(--teal-dark);box-shadow:0 1px 4px #0000000a}.kanban{display:grid;grid-template-columns:repeat(4,minmax(225px,1fr));gap:16px;overflow:auto;padding-bottom:14px}.kanban-column{background:#eae9e0;border:1px solid #e2e3d8;border-radius:12px;padding:13px;min-height:410px}.kanban-heading{display:flex;justify-content:space-between;align-items:center;padding:4px 3px 14px;font-size:11px;font-weight:700}.stage-dot{display:inline-block;width:7px;height:7px;background:var(--teal);border-radius:50%;margin-right:6px}.kanban-column:last-child .stage-dot{background:var(--orange)}.kanban-heading .pill{background:#fff9}.lead-card{background:white;border:1px solid #e2e4db;border-radius:11px;padding:16px;margin-bottom:12px;box-shadow:0 3px 8px #303b3403}.lead-card[draggable=true]{cursor:grab}.lead-card h3{font-size:12px;margin-bottom:5px}.lead-card .location{font-size:10px;color:var(--muted)}.card-head{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:13px}.card-info{font-size:10px;line-height:1.7;color:var(--muted);margin:13px 0}.card-info strong{color:#617468;font-weight:500}.attempts{display:flex;gap:4px;margin:10px 0}.attempts i{width:13px;height:5px;background:#e8ede5;border-radius:2px}.attempts i.filled{background:var(--teal)}.card-bottom{display:flex;justify-content:space-between;align-items:center;border-top:1px solid #f0f0ea;padding-top:12px;font-size:10px;color:var(--muted)}.drop-active{outline:2px dashed var(--teal);outline-offset:-4px}.section-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.client-card{padding:23px}.client-card .school-icon{width:42px;height:42px;margin-bottom:18px}.client-card h2{margin-bottom:8px;font-size:17px}.client-card>p{font-size:12px;color:var(--muted);margin-bottom:19px}.client-meta{display:flex;gap:8px;margin:15px 0}.progress{height:6px;border-radius:4px;background:#eef0e8;overflow:hidden;margin:9px 0 15px}.progress span{display:block;height:100%;background:var(--teal)}.client-footer{display:flex;justify-content:space-between;align-items:center;margin-top:20px;border-top:1px solid var(--border);padding-top:17px;font-size:11px;color:var(--muted)}dialog{border:1px solid var(--border);border-radius:18px;padding:0;color:var(--ink);background:white;box-shadow:0 25px 100px #172d3940}dialog::backdrop{background:#172d3955;backdrop-filter:blur(3px)}.detail-dialog{width:min(960px,95vw);max-height:92vh}.dialog-head{padding:24px 28px;border-bottom:1px solid var(--border);display:flex;align-items:flex-start;justify-content:space-between;gap:16px}.dialog-head h2{font-size:22px}.dialog-head p{color:var(--muted);font-size:12px;margin-top:6px}.detail-tabs{display:flex;overflow:auto;gap:5px;padding:15px 28px 0;border-bottom:1px solid var(--border)}.detail-tabs button{padding:12px 10px;background:white;color:var(--muted);font-size:11px;white-space:nowrap;border-bottom:3px solid transparent}.detail-tabs button.active{color:var(--teal-dark);border-color:var(--teal)}.dialog-body{padding:25px 28px}.detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:20px}.info-box{border:1px solid var(--border);border-radius:12px;padding:20px}.info-box h3{margin-bottom:18px}.info-list{display:grid;grid-template-columns:1fr 1fr;gap:18px;font-size:12px}.info-list dt{font-size:10px;color:var(--muted);margin-bottom:6px}.info-list dd{margin:0;line-height:1.6}.detail-note{padding:16px;background:var(--soft);border-radius:10px;color:var(--teal-dark);font-size:12px;line-height:1.7;margin-top:20px}.timeline{display:grid;gap:0;margin-top:20px}.timeline-item{border-left:2px solid #dceee8;padding:0 0 21px 20px;position:relative}.timeline-item:before{content:'';position:absolute;left:-5px;top:3px;width:8px;height:8px;background:var(--teal);border-radius:50%}.timeline-item p{font-size:12px;line-height:1.6;margin-top:7px}.timeline-item small{color:var(--muted)}.inline-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:20px}.form-dialog{width:min(520px,94vw);max-height:92vh}.form-body{padding:24px 28px}.field{display:block;font-size:11px;font-weight:600;margin-bottom:17px}.field input,.field select,.field textarea{display:block;width:100%;padding:11px;border:1px solid #dce1d7;border-radius:8px;margin-top:7px;background:#fffefb;color:var(--ink)}.field textarea{resize:vertical;min-height:90px}.form-row{display:grid;grid-template-columns:1fr 1fr;gap:14px}.form-actions{display:flex;gap:10px;justify-content:flex-end;margin-top:24px}.task-row{display:flex;align-items:center;gap:14px;padding:18px 0;border-bottom:1px solid var(--border)}.task-row:last-child{border:0}.task-row input{width:18px;height:18px;accent-color:var(--teal)}.task-row .task-text{flex:1}.task-row h3{font-size:13px}.task-row p{color:var(--muted);font-size:11px;margin-top:6px}.task-row.done h3{text-decoration:line-through;color:var(--muted)}.task-row.done{opacity:.65}.empty{padding:34px;text-align:center;color:var(--muted);font-size:13px;line-height:1.8}.check-row{display:flex;align-items:center;gap:10px;padding:13px 0;border-bottom:1px solid var(--border);font-size:12px}.check-row input{accent-color:var(--teal);width:17px;height:17px}.member{display:flex;gap:12px;align-items:center;margin-bottom:20px}.member h3{margin-bottom:5px}.member p{font-size:11px;color:var(--muted)}.permissions{display:flex;gap:6px;flex-wrap:wrap}.demand-card{padding:21px}.demand-card p{font-size:12px;color:var(--muted);line-height:1.7;margin:12px 0}.demand-card .card-bottom{margin-top:15px}.calendar-shell{display:grid;grid-template-columns:1fr 320px;gap:22px}.calendar{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}.calendar .weekday{font-size:10px;text-align:center;padding:10px;color:var(--muted)}.calendar-day{min-height:92px;padding:8px;border:1px solid #edf0e7;margin:0 -1px -1px 0;background:white}.calendar-day .day-num{font-size:11px;padding:4px;width:24px;height:24px;display:grid;place-items:center;border-radius:50%}.calendar-day.today .day-num{background:var(--teal);color:white}.calendar-day.dim{background:#fbfcf8;color:#bfc2b9}.calendar-event{background:var(--soft);color:var(--teal-dark);border-radius:4px;padding:5px;margin-top:5px;font-size:9px;display:block;width:100%;text-align:left;overflow:hidden;text-overflow:ellipsis}.calendar-event.comercial{background:#fff0e3;color:#b86e30}.month-nav{display:flex;align-items:center;gap:12px}.month-nav button{font-size:18px}.toast{position:fixed;bottom:24px;left:calc(50% + 118px);transform:translateX(-50%) translateY(100px);background:var(--ink);color:white;padding:14px 22px;border-radius:10px;z-index:100;font-size:12px;max-width:80vw;transition:.2s;opacity:0}.toast.visible{transform:translateX(-50%);opacity:1}footer{display:flex;justify-content:space-between;gap:20px;padding:16px 38px 23px;color:#969d8e;font-size:9px;letter-spacing:1px}footer span{letter-spacing:0}.notice{font-size:12px;line-height:1.8;background:#fcf5eb;border:1px solid #f1e3ce;border-radius:10px;padding:15px;color:#977342;margin-bottom:22px}.mention{color:var(--teal-dark);font-weight:600}.activity-type{font-size:10px;color:var(--teal-dark);margin-left:8px}.mobile-label{display:none}.detail-summary{display:flex;gap:8px;margin-top:13px;flex-wrap:wrap}.visual-tip{font-size:10px;color:var(--muted);margin-bottom:15px}.report-bars{display:grid;gap:20px}.report-bars .funnel-row{grid-template-columns:130px 1fr 60px}.highlight-panel{background:var(--teal-dark);color:white}.highlight-panel p{line-height:1.8;color:#d2e8df;margin:16px 0}.highlight-panel .button{background:#fff;color:var(--teal-dark)}.mini-kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0}.mini-kpi>div{background:#f5f7f1;padding:16px;border-radius:9px}.mini-kpi strong{font:800 22px Manrope;display:block;margin-bottom:5px}.mini-kpi small{color:var(--muted)}
@media(min-width:1550px){main{max-width:1540px;margin:auto}.kanban{grid-template-columns:repeat(4,minmax(245px,1fr))}}
@media(max-width:1180px){.sidebar{width:205px;padding:30px 16px}.shell{margin-left:205px}main{padding:28px}.topbar{padding:0 28px}.dashboard-grid{grid-template-columns:1fr}.section-grid{grid-template-columns:repeat(2,1fr)}.calendar-shell{grid-template-columns:1fr}.toast{left:calc(50% + 102px)}.stat{padding:18px}.stat-top{font-size:11px}}
@media(max-width:760px){.sidebar{transform:translateX(-100%);transition:.2s;width:236px;box-shadow:20px 0 60px #0002}.sidebar.open{transform:translateX(0)}.shell{margin-left:0}.menu-button{display:block}.topbar{padding:0 18px;height:65px;gap:12px}.topbar>span{display:none}.top-actions{gap:12px;width:100%;justify-content:flex-end}.global-search input{width:140px}.date-label{display:none}main{padding:23px 18px}.page-heading{align-items:flex-start;flex-wrap:wrap;margin-bottom:22px}h1{font-size:25px}.stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.stat{padding:16px}.stat-value{font-size:26px}.stat-top{font-size:10px}.panel{padding:18px}.section-grid,.detail-grid{grid-template-columns:1fr}.funnel-row{grid-template-columns:135px 1fr 20px;font-size:10px}.toolbar input{min-width:0;flex:1;width:150px}.toolbar .spacer{display:none}.toolbar select{max-width:170px}.kanban{grid-template-columns:repeat(4,235px)}.calendar-day{min-height:70px;padding:4px}.calendar-event{font-size:8px;padding:3px}.calendar .weekday{font-size:9px}.dialog-head,.dialog-body,.form-body{padding:20px}.detail-tabs{padding-left:12px;padding-right:12px}.info-list{gap:14px}.toast{left:50%;width:max-content;max-width:90vw}.task-row{gap:9px;flex-wrap:wrap}.task-row .task-text{min-width:180px}.task-row>.avatar{display:none}footer{padding:15px 18px;flex-direction:column;gap:8px}.form-row{grid-template-columns:1fr}.mini-kpi{gap:7px}.mini-kpi>div{padding:11px}.mini-kpi small{font-size:9px}.calendar-shell{gap:15px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}

/* ---- Versão operacional: login, formulários e estados ---- */
#auth{display:none}
body.auth #auth{display:grid;place-items:center;min-height:100vh;padding:24px}
body.auth .sidebar,body.auth .shell{display:none}
.auth-card{background:#fffdf9;border:1px solid var(--border);border-radius:20px;padding:38px 34px;width:min(420px,100%);box-shadow:0 20px 60px #263b3812}
.auth-card .brand{margin-bottom:30px}
.auth-card h1{font-size:26px;margin-bottom:6px}
.auth-card .subtitle{margin-bottom:24px}
.auth-card .button{width:100%;justify-content:center;margin-top:6px}
.auth-card .form-actions .button{width:auto}
.form-error{color:#a53d35;font-size:12px;min-height:16px;margin:4px 0 10px;font-weight:600}
.form-error:empty{min-height:0;margin:0}
.check-field{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:500;margin:0 0 12px;cursor:pointer}
.check-field input{width:16px;height:16px;accent-color:var(--teal)}
fieldset.field.multi{border:1px solid #dce1d7;border-radius:8px;padding:10px 12px 2px}
fieldset.field.multi legend{padding:0 4px}
.form-dialog{width:min(640px,95vw)}
.form-body h3{font-size:13px;margin:8px 0 14px;color:var(--teal-dark);letter-spacing:.3px}
.form-row{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.kit-row{display:grid;grid-template-columns:1.1fr 1fr 1.3fr .7fr .8fr;gap:8px;border-bottom:1px dashed var(--border);margin-bottom:12px}
.kit-row .field{margin-bottom:10px;font-size:10px}
.kit-row .field input,.kit-row .field select{padding:8px}
.checklist{list-style:none;padding:0;margin:14px 0;font-size:12px;line-height:2;color:var(--muted)}
.checklist li.done{color:var(--teal-dark);font-weight:600}
.text-link{color:var(--teal-dark);text-decoration:underline;text-underline-offset:2px;font-size:12px}
.info-box{margin-bottom:18px}
.info-box h4,.dialog-body h4{font-size:12px;margin:20px 0 10px;color:var(--teal-dark)}
tr.inactive,.panel.inactive{opacity:.55}
.danger{color:#a53d35!important}
.sync{font-size:10px;color:var(--muted);display:flex;align-items:center;gap:6px}
.sync::before{content:'';width:7px;height:7px;border-radius:50%;background:var(--teal)}
body.busy .sync::before{background:var(--orange);animation:pulse 1s infinite}
body.busy{cursor:progress}
@keyframes pulse{50%{opacity:.3}}
.logout{background:none;color:var(--muted);font-size:11px;text-decoration:underline;padding:0;margin-top:10px;text-align:left}
.sidebar-links{display:flex;flex-direction:column;align-items:flex-start}
@media(max-width:760px){.kit-row{grid-template-columns:1fr 1fr}.auth-card{padding:28px 22px}}
@media(prefers-reduced-motion:reduce){body.busy .sync::before{animation:none}}
.auth-card .visual-tip{margin-top:16px;line-height:1.6}
.form-body>p.subtitle{margin-bottom:18px}
@media(max-width:760px){.toolbar input[type=search]{flex:1 1 100%;min-width:0}}
.imp-table{max-height:320px;overflow:auto;border:1px solid var(--border);border-radius:10px;margin-top:10px}
.imp-table td{font-size:12px;vertical-align:top}
details summary{cursor:pointer;margin-bottom:6px}
.heading-actions{display:flex;gap:10px;flex-wrap:wrap}
.toast.erro{background:#a53d35;color:#fff;max-width:min(560px,92vw)}

/* ===================================================================
   Estoque Alicerces · componentes próprios (mesmos tokens do CRM)
   =================================================================== */
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);border:0}
:focus-visible{outline:2px solid var(--teal-dark);outline-offset:2px}
.nav-link .count.teal{background:var(--soft);color:var(--teal-dark)}
.stats.cinco{grid-template-columns:repeat(5,minmax(0,1fr))}
.grupo-kpi{display:flex;align-items:center;gap:10px;margin:4px 0 12px}
.grupo-kpi h2{font-size:15px}
.grupo-kpi .pill{font-size:10px}
.stat.destaque{border-color:#cfe3dd;background:#fbfefd}
.stat.alerta .stat-value{color:#b0621f}
.nota-filtro{font-size:11px;color:var(--muted);margin:-14px 0 22px}
.filtros{background:#fffdf9;border:1px solid var(--border);border-radius:12px;padding:12px 14px;margin-bottom:24px}
.filtros .toolbar{margin:0}
.filtros label.mini{display:flex;flex-direction:column;gap:4px;font-size:10px;font-weight:600;color:var(--muted)}
.filtros select,.filtros input{min-width:0!important}
.dash-grid{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:20px;margin-bottom:20px}
.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
th.num{text-align:right}
td.zero{color:#c3c8bf}
.ed-antiga td:first-child{box-shadow:inset 3px 0 0 var(--orange)}
.ed-antiga .tag-antiga{display:inline-block;margin-left:6px}
tr.clicavel{cursor:pointer}
tr.clicavel:hover td{background:#fafcf8}
.status-pill.reservado{background:#fff0e3;color:#b0621f}
.status-pill.processando{background:#efeaf8;color:#7a64a0}
.status-pill.confirmada{background:var(--soft);color:var(--teal-dark)}
.status-pill.cancelado{background:#fbe8e5;color:#ac5147}
.status-pill.expirada{background:#eceee8;color:#7b8477}
.lista-curta{display:grid;gap:0}
.lista-curta .linha{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px solid #f0f0e9;font-size:12px}
.lista-curta .linha:last-child{border:0}
.lista-curta small{display:block;color:var(--muted);margin-top:3px;font-size:10px}
.barras{display:grid;gap:16px}
.barra-linha{display:grid;grid-template-columns:150px 1fr 70px;gap:12px;align-items:center;font-size:11px}
.barra-linha .bar-track{height:14px;display:flex}
.barra-linha .bar-fill.avulso{background:var(--orange);border-radius:0 4px 4px 0}
.barra-linha .bar-fill.kit{border-radius:4px 0 0 4px}
.legenda{display:flex;gap:16px;font-size:10px;color:var(--muted);margin-top:14px}
.legenda i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px;background:var(--teal)}
.legenda i.avulso{background:var(--orange)}
.legenda i.reserva{background:#f8d7b9}

/* Inventário em grade */
.inv-cab{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;align-items:end}
.inv-cab .field{margin-bottom:0}
.inv-dica{font-size:12px;line-height:1.7;color:var(--muted);margin:16px 0 4px}
.inv-acoes{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:16px 0}
.inv-acoes .spacer{flex:1}
.inv-resumo{font-size:12px;color:var(--muted)}
.inv-resumo strong{color:var(--ink)}
.inv-tabela{border-collapse:separate;border-spacing:0}
.inv-tabela th,.inv-tabela td{padding:8px 6px;text-align:center}
.inv-tabela thead th{position:sticky;top:0;z-index:2;background-clip:padding-box}
.inv-tabela thead tr:first-child th{top:0;height:34px}
.inv-tabela thead tr:nth-child(2) th{top:34px;background:#fafbf7;box-shadow:0 1px 0 #e3e6dd}
.inv-tabela th.grupo{font-size:10px;letter-spacing:.4px;color:var(--teal-dark);background:#f3f8f6;border-left:1px solid #e3ece8}
.inv-tabela th.sub{font-size:9px;border-left:1px solid #edf0ea}
.inv-tabela td{border-left:1px solid #f0f2ec}
.inv-tabela td.faixa,.inv-tabela th.faixa{position:sticky;left:0;background:#fff;text-align:left;font-weight:700;font-size:12px;white-space:nowrap;z-index:1;border-left:0;box-shadow:1px 0 0 #eee}
.inv-tabela thead th.faixa{background:#fafbf7;z-index:3}
.inv-tabela tr.seg td{background:#fbf8f2;text-align:left;font:700 11px Manrope,Arial;color:var(--teal-dark);letter-spacing:.3px;padding:10px 12px}
.inv-cel{display:grid;gap:3px;justify-items:center}
.inv-cel input{width:56px;padding:7px 4px;border:1px solid #dce1d7;border-radius:7px;text-align:center;background:#fffefb;color:var(--ink);font-variant-numeric:tabular-nums}
.inv-cel input::placeholder{color:#b6bdb2}
.inv-cel small{font-size:9px;color:#a0a69c;white-space:nowrap}
.inv-cel.preenchido input{border-color:var(--teal);background:#f4fbf9}
.inv-cel.mudou input{border-color:var(--orange);background:#fff8f1}
.inv-cel.mudou small{color:#b0621f;font-weight:700}
.inv-cel.nao-se-aplica{color:#d0d3cb;font-size:11px}
.inv-tabela td.vazio{background:repeating-linear-gradient(135deg,#fafaf6,#fafaf6 6px,#f3f3ee 6px,#f3f3ee 12px)}

/* Detalhe da solicitação */
.acoes-status{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
.obs-interna textarea{min-height:110px}
.mini-tabela td,.mini-tabela th{padding:10px 8px;font-size:12px}
.prazo{font-size:11px;color:var(--muted)}
.prazo.vencendo{color:#b0621f;font-weight:700}
.link-formulario{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px}
.link-formulario code{font-size:11px;padding:7px 9px;max-width:100%;overflow-wrap:anywhere}
.cfg-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
.cfg-grid .panel p.subtitle{margin:0 0 16px}
.switch-linha{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--border);font-size:12px}
.switch-linha:last-child{border:0}
.senha-revelada{background:#fff8ef;border:1px dashed var(--orange);border-radius:10px;padding:14px;font-size:13px;line-height:1.8;margin-top:12px}
.senha-revelada code{font-size:15px;font-weight:700}

/* Formulário público */
body.publico{background:var(--bg)}
.pub-topo{background:#fffdf9;border-bottom:1px solid #e4e3d9}
.pub-topo .dentro{max-width:920px;margin:auto;padding:20px 22px;display:flex;align-items:center;justify-content:space-between;gap:16px}
.pub-topo .brand{font-size:26px}
.pub-topo .brand-mark{width:34px;height:38px;font-size:34px}
.pub-topo p{font-size:12px;color:var(--muted);text-align:right;line-height:1.5}
.pub-main{max-width:920px;margin:auto;padding:30px 22px 50px}
.pub-intro h1{font-size:28px}
.pub-intro .subtitle{max-width:640px}
.passo{display:flex;align-items:center;gap:12px;margin-bottom:20px}
.passo .numero{width:30px;height:30px;border-radius:50%;background:var(--teal);color:#fff;display:grid;place-items:center;font:800 14px Manrope,Arial;flex-shrink:0}
.passo h2{font-size:17px}
.passo p{font-size:12px;color:var(--muted);margin-top:3px}
.pub-main .panel{margin-bottom:20px}
.seletor{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 14px}
.seletor .field{margin-bottom:0}
.seletor .field select:disabled,.seletor .field input:disabled{background:#f3f3ee;color:#a5aaa1}
.seletor-acoes{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:16px}
.disp-info{font-size:12px;color:var(--muted)}
.disp-info.ok{color:var(--teal-dark);font-weight:600}
.disp-info.esgotado{color:#ac5147;font-weight:600}
.carrinho{margin-top:20px;border-top:1px solid var(--border);padding-top:6px}
.carrinho-item{display:grid;grid-template-columns:1fr 112px 32px;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid #f0f0e9}
.carrinho-item:last-child{border:0}
.carrinho-item strong{font-size:13px}
.carrinho-item small{display:block;color:var(--muted);font-size:11px;margin-top:3px}
.carrinho-item small.alerta{color:#ac5147;font-weight:600}
.qtd-ctrl{display:flex;align-items:center;border:1px solid #dce1d7;border-radius:8px;overflow:hidden;background:#fff}
.qtd-ctrl button{width:32px;height:34px;background:#f4f7f1;color:var(--teal-dark);font-size:16px;font-weight:700}
.qtd-ctrl button:disabled{opacity:.35}
.qtd-ctrl input{width:48px;border:0;text-align:center;font-weight:700;color:var(--ink);background:#fff;padding:0;height:34px}
.carrinho-total{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);padding-top:12px}
.carrinho-vazio{font-size:12px;color:var(--muted);padding:16px 0 4px}
.campo-num{display:flex;gap:10px;align-items:flex-end}
.campo-num .field{flex:1}
.campo-num .check-field{margin-bottom:28px;white-space:nowrap}
.cep-status{font-size:10px;color:var(--muted);font-weight:500;margin-left:6px}
.projeto-opcoes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.projeto-op{display:flex;gap:12px;align-items:flex-start;border:1px solid var(--border);border-radius:12px;padding:16px;cursor:pointer;background:#fffefb}
.projeto-op input{margin-top:2px;width:18px;height:18px;accent-color:var(--teal)}
.projeto-op strong{display:block;font-size:14px;font-family:Manrope,Arial}
.projeto-op small{color:var(--muted);font-size:12px}
.projeto-op:has(input:checked){border-color:var(--teal);background:var(--soft);box-shadow:inset 0 -3px 0 var(--teal)}
.armadilha{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.enviar-barra{display:flex;justify-content:flex-end;gap:10px;align-items:center;flex-wrap:wrap}
.enviar-barra .form-error{flex:1 1 100%;text-align:right;margin:0}
.resumo-bloco{margin-bottom:18px}
.resumo-bloco h3{font-size:13px;color:var(--teal-dark);margin-bottom:8px}
.resumo-ed{display:inline-block;background:#fff0e3;color:#b0621f;border-radius:6px;padding:2px 7px;font-size:11px;font-weight:700;margin:2px 4px 2px 0}
.sucesso{text-align:center;padding:40px 24px}
.sucesso .selo{width:64px;height:64px;border-radius:50%;background:var(--soft);color:var(--teal-dark);display:grid;place-items:center;font-size:30px;margin:0 auto 18px}
.sucesso .protocolo{display:inline-block;font:800 26px Manrope,Arial;letter-spacing:-.5px;color:var(--teal-dark);background:var(--soft);border-radius:12px;padding:10px 18px;margin:14px 0}
.sucesso .tabela-sucesso{max-width:600px;margin:18px auto 0;text-align:left}
.fechado{text-align:center;padding:50px 24px;color:var(--muted);line-height:1.8}
.pub-rodape{max-width:920px;margin:auto;padding:0 22px 30px;font-size:10px;color:#969d8e;letter-spacing:.5px;line-height:1.7}
@media(max-width:1180px){.stats.cinco{grid-template-columns:repeat(3,minmax(0,1fr))}.cfg-grid,.dash-grid{grid-template-columns:1fr}}
@media(max-width:760px){
  .stats.cinco{grid-template-columns:repeat(2,minmax(0,1fr))}
  .inv-cab{grid-template-columns:1fr 1fr}
  .seletor{grid-template-columns:1fr 1fr}
  .projeto-opcoes{grid-template-columns:1fr}
  .barra-linha{grid-template-columns:100px 1fr 56px}
  .pub-topo p{display:none}
  .pub-intro h1{font-size:24px}
  .carrinho-item{grid-template-columns:1fr 104px 30px;gap:8px}
}
@media(max-width:460px){.seletor{grid-template-columns:1fr}.inv-cab{grid-template-columns:1fr}}
body.publico .toast{left:50%}
body.publico .form-row{row-gap:0}
body.publico .sec-title{margin:10px 0 14px}

/* Referência de códigos · segmentação de dados no estilo do Excel */
.slicers{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:20px;align-items:start}
.slicer{background:#fff;border:1px solid var(--border);border-radius:12px;box-shadow:var(--shadow);overflow:hidden}
.slicer-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 10px 8px 14px;border-bottom:1px solid #f0f0e9;font:700 12px Manrope,Arial;color:var(--ink)}
.slicer-head>div{display:flex;gap:4px}
.slicer-ico{width:28px;height:26px;border-radius:6px;background:transparent;color:var(--muted);display:grid;place-items:center;font-size:10px;letter-spacing:-1px}
.slicer-ico svg{width:15px;height:15px}
.slicer-ico:hover:not(:disabled){background:#f3f5ef;color:var(--teal-dark)}
.slicer-ico.ativo{background:var(--soft);color:var(--teal-dark)}
.slicer-ico:disabled{opacity:.3;cursor:default}
.slicer-itens{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px;padding:10px;max-height:178px;overflow:auto}
.slicer-item{padding:8px 6px;border-radius:7px;border:1px solid #e1e5dc;background:#fbfcf9;color:#4f5c53;font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.slicer-item:hover{border-color:var(--teal);color:var(--teal-dark)}
.slicer-item.on{background:var(--teal);border-color:var(--teal);color:#fff}
.slicer-item.sem-dados{background:#f6f6f2;color:#bcc1b8;border-color:#eceee8}
.slicer-item.sem-dados.on{background:#a7d5ca;border-color:#a7d5ca;color:#fff}
.ref-wrap{max-height:62vh}
.ref-tabela thead th{position:sticky;top:0;z-index:2}
.ref-tabela td{padding:11px 12px}
.ref-cod{white-space:nowrap}
.ref-cod code{font:600 12px ui-monospace,Consolas,monospace;background:#f4f7f2;border-radius:6px;padding:4px 7px;color:var(--ink);user-select:all}
.copiar{width:28px;height:28px;margin-left:6px;border-radius:7px;background:transparent;color:var(--teal-dark);display:inline-grid;place-items:center;vertical-align:middle;font-weight:800}
.copiar svg{width:15px;height:15px}
.copiar:hover{background:var(--soft)}
.copiar.ok{background:var(--teal);color:#fff}
@media(max-width:1180px){.slicers{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){.slicers{grid-template-columns:1fr}}
.slicers{grid-template-columns:.8fr 1.1fr 1.6fr .9fr}
.slicer-itens{max-height:250px}
.slicer-itens.s-segmento{grid-template-columns:1fr}
.slicer-itens.s-faixa{grid-template-columns:repeat(auto-fill,minmax(78px,1fr))}
@media(max-width:1180px){.slicers{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){.slicers{grid-template-columns:1fr}.slicer-itens{max-height:170px}}

/* Forma de pagamento (formulário das famílias) */
.pagto-opcoes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.parcelas{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:16px;padding:14px 16px;background:#fbf8f2;border:1px dashed #e8d9c4;border-radius:12px}
.parcelas-rotulo{font-size:12px;font-weight:700;color:var(--ink);margin-right:6px}
.parcela-op{display:flex;align-items:center;gap:8px;padding:9px 14px;border:1px solid var(--border);border-radius:10px;background:#fff;cursor:pointer;font-size:13px;font-weight:600}
.parcela-op input{accent-color:var(--orange);width:16px;height:16px}
.parcela-op:has(input:checked){border-color:var(--orange);background:#fff4ea;color:#b0621f}
@media(max-width:760px){.pagto-opcoes{grid-template-columns:1fr}.parcelas{flex-direction:column;align-items:stretch}}

/* Painel de saldo disponível (saldo.html e área da equipe) */
.stats.tres{grid-template-columns:repeat(3,minmax(0,1fr))}
.sv-dentro,.sv-main{max-width:1240px}
.sv-hora{color:var(--muted);font-size:11px}
.sv-wrap{border:1px solid var(--border);border-radius:12px;background:#fff;max-height:75vh}
.sv-tabela td.sv-cel{font-variant-numeric:tabular-nums;font-size:13px;min-width:54px}
.sv-tabela td.sv-cel.tem{font-weight:800;color:var(--teal-dark);background:#f2faf7}
.sv-tabela td.sv-cel.zero{color:#c9cdc4}
.sv-legenda{font-size:11px;color:var(--muted);margin-top:12px;line-height:2}
.sv-chip{display:inline-block;min-width:26px;height:20px;line-height:20px;text-align:center;border-radius:5px;border:1px solid #eceee8;font-weight:800;font-size:11px;vertical-align:middle}
.sv-chip.tem{background:#f2faf7;color:var(--teal-dark)}
.sv-chip.zero{color:#c9cdc4;background:#fff}
.sv-chip.vazio{background:repeating-linear-gradient(135deg,#fafaf6,#fafaf6 4px,#f0f0eb 4px,#f0f0eb 8px)}
@media(max-width:760px){.stats.tres{grid-template-columns:1fr}}

/* Avisos de nova solicitação (Configurações) */
.avisos-panel .lista-curta small{margin-top:4px}
.inativo-aviso strong{color:var(--muted)}
.checks-projetos{display:flex;gap:18px;flex-wrap:wrap}
.ajuda-callmebot{background:#fbf8f2;border:1px dashed #e8d9c4;border-radius:10px;padding:10px 14px;font-size:12px;line-height:1.7;margin:4px 0 6px}
.ajuda-callmebot summary{cursor:pointer;font-weight:700;color:var(--teal-dark)}
.ajuda-callmebot ol{margin:8px 0 6px 18px}
.ajuda-callmebot code{font-size:11px}

/* Curso Renovando a Mente do Educador (formulário) */
.curso-opcoes{display:grid;grid-template-columns:repeat(2,minmax(0,220px));gap:12px}
@media(max-width:760px){.curso-opcoes{grid-template-columns:1fr 1fr}}

/* Saldo por edição (painel das clientes) */
.sv-edicoes{margin-bottom:20px}
.sv-edicoes-tit{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:10px}
.sv-edicoes-tit strong{font:700 14px Manrope,Arial;color:var(--ink)}
.sv-edicoes-tit small{font-size:11px;color:var(--muted)}
.sv-ed-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px}
.sv-ed{display:grid;gap:4px;text-align:left;padding:14px 16px;border-radius:12px;border:1px solid var(--border);background:#fff;box-shadow:var(--shadow);cursor:pointer}
.sv-ed:hover{border-color:var(--teal)}
.sv-ed-ano{font:800 15px Manrope,Arial;color:var(--teal-dark)}
.sv-ed-num{font-size:12px;color:var(--muted)}
.sv-ed-num b{font-size:16px;color:var(--ink);font-variant-numeric:tabular-nums}
.sv-ed.on{background:var(--teal);border-color:var(--teal)}
.sv-ed.on .sv-ed-ano,.sv-ed.on .sv-ed-num,.sv-ed.on .sv-ed-num b{color:#fff}
.sv-ed.vazia{opacity:.6}

/* Tabela de preços */
.precos-tabela th,.precos-tabela td{padding:16px 18px}
.precos-tabela td.preco{font:800 17px Manrope,Arial;color:var(--teal-dark);font-variant-numeric:tabular-nums}
.precos-notas{margin-top:16px;font-size:12px;line-height:1.8;color:var(--ink)}
.precos-notas .secondary-text{display:block;margin-top:4px}
.mini-tabela tfoot td{border-top:2px solid var(--border);background:#fbfcf9}
.curso-preco{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:20px;border-left:4px solid var(--orange)}
.curso-preco h2{font-size:16px;margin-top:4px}
.curso-preco small{color:var(--muted);font-size:12px}
.curso-valor{font:800 24px Manrope,Arial;color:#b0621f;white-space:nowrap}
