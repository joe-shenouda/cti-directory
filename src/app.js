
const CATEGORIES = ["Technical IOC Feeds","Dark Web & Brand Protection","Vulnerability & Exploit Intel","Strategic & Geopolitical TI","Attack Surface Management","ICS/SCADA Threat Intel"];

const SOLUTION_TYPES = [
  { key:"IOC Feed", icon:"fa-bolt", cls:"feed", desc:"Raw indicator feeds (IPs, domains, hashes)" },
  { key:"TIP Platform", icon:"fa-diagram-project", cls:"tip", desc:"Threat intelligence platforms (TIP)" },
  { key:"Sandboxing", icon:"fa-cube", cls:"sandbox", desc:"Interactive / automated malware detonation" },
  { key:"ASM", icon:"fa-network-wired", cls:"asm", desc:"Attack surface management / external recon" },
  { key:"Threat Intel Source", icon:"fa-tower-broadcast", cls:"ti-source", desc:"Curated geopolitical / adversary intelligence" },
  { key:"Brand Protection", icon:"fa-fingerprint", cls:"brand", desc:"Brand abuse & impersonation monitoring" },
  { key:"ICS/SCADA", icon:"fa-industry", cls:"ics", desc:"Operational technology threat intel" },
  { key:"Vulnerability Intel", icon:"fa-bug", cls:"vuln", desc:"Vulnerability & exploit intelligence" }
];

const DEPLOYMENT_TYPES = [
  { key:"cloud-saa", label:"Cloud SaaS", icon:"fa-cloud", desc:"Hosted by vendor; no infrastructure required" },
  { key:"hybrid", label:"Hybrid (Cloud + On-Prem)", icon:"fa-cloud-arrow-up", desc:"Cloud SaaS with optional on-prem component" },
  { key:"on-prem", label:"On-Premises Appliance", icon:"fa-server", desc:"Customer-deployed appliance or software" },
  { key:"air-gapped", label:"Air-Gapped / Private Cloud", icon:"fa-lock", desc:"Fully offline; no internet egress" },
  { key:"self-hosted", label:"Self-Hosted (Open Source)", icon:"fa-code-branch", desc:"Open source; deploy in your environment" }
];

const MODEL_META = {
  free:     { label:"Free / open source", icon:"fa-gift", cls:"model-free" },
  freemium: { label:"Free tier + paid", icon:"fa-layer-group", cls:"model-freemium" },
  paid:     { label:"Paid: published price", icon:"fa-tag", cls:"model-paid" },
  quote:    { label:"Quote only", icon:"fa-file-signature", cls:"model-quote" },
  bundled:  { label:"Included in a bundle", icon:"fa-link", cls:"model-bundled" }
};

const state = {
  search:"", category:"", solution:"", deployment:"", pricing:"", sort:"default",
  view:"cards", selected:new Set(), expandAll:false
};

const refs = {
  toast:document.getElementById("toast"),
  toastMsg:document.getElementById("toastMsg"),
  searchInput:document.getElementById("searchInput"),
  searchClear:document.getElementById("searchClear"),
  categorySelect:document.getElementById("categorySelect"),
  solutionSelect:document.getElementById("solutionSelect"),
  deploymentSelect:document.getElementById("deploymentSelect"),
  pricingSelect:document.getElementById("pricingSelect"),
  sortSelect:document.getElementById("sortSelect"),
  viewCards:document.getElementById("viewCards"),
  viewTable:document.getElementById("viewTable"),
  quickPricingChips:document.getElementById("quickPricingChips"),
  resetFiltersBtn:document.getElementById("resetFiltersBtn"),
  resultCount:document.getElementById("resultCount"),
  activeBadge:document.getElementById("activeBadge"),
  activeBadgeText:document.getElementById("activeBadgeText"),
  expandAllToggle:document.getElementById("expandAllToggle"),
  cardsViewContainer:document.getElementById("cardsViewContainer"),
  tableViewContainer:document.getElementById("tableViewContainer"),
  emptyState:document.getElementById("emptyState"),
  statsStrip:document.getElementById("statsStrip"),
  compareBtn:document.getElementById("compareBtn"),
  compareCount:document.getElementById("compareCount"),
  compareDock:document.getElementById("compareDock"),
  dockChips:document.getElementById("dockChips"),
  dockCount:document.getElementById("dockCount"),
  dockOpen:document.getElementById("dockOpen"),
  dockClear:document.getElementById("dockClear"),
  compareModal:document.getElementById("compareModal"),
  detailModal:document.getElementById("detailModal"),
  exportCsvBtn:document.getElementById("exportCsvBtn"),
  copyJsonBtn:document.getElementById("copyJsonBtn"),
  marketOpenBtn:document.getElementById("marketOpenBtn"),
  insightModal:document.getElementById("insightModal"),
  footerMeta:document.getElementById("footerMeta")
};

function escapeHTML(s){
  return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c];
  });
}

function highlight(text, q){
  if(!q) return escapeHTML(text);
  var esc = escapeHTML(text);
  var qEsc = q.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&");
  try {
    return esc.replace(new RegExp("(" + qEsc + ")", "gi"), "<mark>$1</mark>");
  } catch(e) { return esc; }
}

function categoryClass(c){
  return ({
    "Technical IOC Feeds":"cat-tech",
    "Dark Web & Brand Protection":"cat-dark",
    "Vulnerability & Exploit Intel":"cat-vuln",
    "Strategic & Geopolitical TI":"cat-strat",
    "Attack Surface Management":"cat-asm",
    "ICS/SCADA Threat Intel":"cat-ics"
  })[c] || "cat-tech";
}

function categoryIcon(c){
  return ({
    "Technical IOC Feeds":"fa-bug",
    "Dark Web & Brand Protection":"fa-user-secret",
    "Vulnerability & Exploit Intel":"fa-triangle-exclamation",
    "Strategic & Geopolitical TI":"fa-earth-americas",
    "Attack Surface Management":"fa-network-wired",
    "ICS/SCADA Threat Intel":"fa-industry"
  })[c] || "fa-shield";
}

function solutionClass(s){
  return ({
    "IOC Feed":"feed",
    "TIP Platform":"tip",
    "Sandboxing":"sandbox",
    "ASM":"asm",
    "Threat Intel Source":"ti-source",
    "Brand Protection":"brand",
    "ICS/SCADA":"ics",
    "Vulnerability Intel":"vuln"
  })[s] || "";
}

function avatarClass(id){ return ["","alt-1","alt-2","alt-3","alt-4","alt-5","alt-6","alt-7","alt-8","alt-9"][id % 10]; }

function avatarInitials(name){
  return String(name).replace(/\(.*?\)/g,"").split(/[\s()-]+/).filter(Boolean).slice(0,2).map(function(w){ return w[0]; }).join("").toUpperCase();
}

function deploymentLabel(k){
  var d = DEPLOYMENT_TYPES.filter(function(x){ return x.key === k; })[0];
  return d ? d.label : (k || "Unknown");
}

function deploymentIcon(k){
  var d = DEPLOYMENT_TYPES.filter(function(x){ return x.key === k; })[0];
  return d ? d.icon : "fa-server";
}

function modelMeta(m){ return MODEL_META[m] || MODEL_META.quote; }

function niceDate(iso){
  var p = String(iso || "").split("-");
  if(p.length !== 3) return iso || "";
  var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return String(Number(p[2])) + " " + months[Number(p[1]) - 1] + " " + p[0];
}

function statHTML(icon, color, label, value, sub){
  return '<div class="stat"><div class="stat-label"><i class="fa-solid ' + icon + '" style="color:' + color + ';font-size:11px"></i> ' + label + '</div><div class="stat-value">' + value + '</div><div class="stat-sub">' + sub + '</div></div>';
}

function renderKPIs(){
  var total = SUMMARY.vendors;
  var pub = SUMMARY.has_published_price;
  var free = SUMMARY.has_free;
  var quote = SUMMARY.quote_only;
  var tiers = SUMMARY.tiers;
  refs.statsStrip.innerHTML =
    statHTML("fa-shield-halved", "var(--primary)", "Vendors indexed", total, "verified CTI-relevant entries") +
    statHTML("fa-tag", "var(--cyan)", "Published paid prices", pub, "20 numeric starting prices, 2 from-rates") +
    statHTML("fa-gift", "var(--success)", "Free / community tiers", free, "no-cost access listed") +
    statHTML("fa-file-signature", "var(--amber)", "Quote only", quote, "no public list price found") +
    statHTML("fa-layer-group", "var(--purple)", "Plans / tiers documented", tiers, "vendor-named pricing tiers") +
    statHTML("fa-calendar-check", "var(--pink)", "Last verified", "19 Dec 2026", "pages checked; 22 price links rechecked 30 Dec");
}

function buildSearchHay(v){
  var parts = [v.name, v.domain, v.category, v.pricing_model, v.entry_label, v.pricing_note, v.deployment, deploymentLabel(v.deployment)];
  parts = parts.concat(v.solution_types || []);
  (v.tiers || []).forEach(function(t){
    parts.push(t.tier_name, t.price, t.billing, t.kind);
    (t.features || []).forEach(function(f){ parts.push(f); });
  });
  return parts.join(" ").toLowerCase();
}

function matchesPricing(v, mode){
  if(!mode) return true;
  if(mode === "free") return !!v.hasFree;
  if(mode === "published") return !!v.hasPublishedPrice;
  if(mode === "quote") return v.pricing_model === "quote";
  if(mode === "paid-only") return !v.hasFree;
  if(mode === "bundle") return v.pricing_model === "bundled";
  if(mode === "lt500") return v.minPaidPrice !== null && v.minPaidPrice < 500;
  return true;
}

function getFiltered(){
  var q = state.search.trim().toLowerCase();
  return DATASET.filter(function(v){
    if(state.category && v.category !== state.category) return false;
    if(state.solution && (v.solution_types || []).indexOf(state.solution) === -1) return false;
    if(state.deployment && v.deployment !== state.deployment) return false;
    if(!matchesPricing(v, state.pricing)) return false;
    if(q && buildSearchHay(v).indexOf(q) === -1) return false;
    return true;
  });
}

function sortCompanies(list){
  var arr = list.slice();
  if(state.sort === "name-asc") arr.sort(function(a,b){ return a.name.localeCompare(b.name); });
  else if(state.sort === "name-desc") arr.sort(function(a,b){ return b.name.localeCompare(a.name); });
  else if(state.sort === "price-asc") arr.sort(function(a,b){ return (a.minPaidPrice == null ? Infinity : a.minPaidPrice) - (b.minPaidPrice == null ? Infinity : b.minPaidPrice); });
  else if(state.sort === "price-desc") arr.sort(function(a,b){ return (b.minPaidPrice == null ? -1 : b.minPaidPrice) - (a.minPaidPrice == null ? -1 : a.minPaidPrice); });
  else if(state.sort === "tiers-desc") arr.sort(function(a,b){ return b.tierCount - a.tierCount; });
  return arr;
}

function tierTagHTML(t){
  var out = [];
  if(t.kind === "free") out.push('<span class="tag tag-free"><i class="fa-solid fa-gift"></i> Free</span>');
  else if(t.kind === "quote") out.push('<span class="tag tag-ent"><i class="fa-solid fa-file-signature"></i> Quote</span>');
  else if(t.kind === "included") out.push('<span class="tag tag-ent"><i class="fa-solid fa-link"></i> Included</span>');
  else out.push('<span class="tag tag-pro"><i class="fa-solid fa-tag"></i> Published</span>');
  if(t.is_enterprise_gated && t.kind !== "quote" && t.kind !== "free" && t.kind !== "included"){
    out.push('<span class="tag tag-ent"><i class="fa-solid fa-lock"></i> Gated</span>');
  }
  return out.join(" ");
}

function tierBoxHTML(t, inDetail){
  var free = t.kind === "free", quote = t.kind === "quote", inc = t.kind === "included";
  var priceCls = (free || inc) ? "free" : (quote ? "custom" : "");
  var features = t.features || [];
  var limit = inDetail ? features.length : 3;
  var featItems = features.map(function(f, i){
    var collapsed = (!inDetail && !state.expandAll && i >= limit) ? "collapsed" : "";
    var ico = quote ? "fa-circle-info" : "fa-check";
    return '<li class="' + collapsed + '"><i class="fa-solid ' + ico + '"></i> <span>' + highlight(f, state.search) + '</span></li>';
  }).join("");
  return '<div class="tier-box ' + ((state.expandAll || inDetail) ? 'expanded' : '') + '">' +
    '<div class="tier-head">' +
      '<span class="tier-name">' + highlight(t.tier_name, state.search) + '</span>' +
      '<span class="tier-price ' + priceCls + '">' + highlight(t.price, state.search) + '</span>' +
    '</div>' +
    '<div class="tier-meta">' + tierTagHTML(t) + (t.billing ? '<span>· ' + escapeHTML(t.billing) + '</span>' : '') + '</div>' +
    (featItems ? '<ul class="tier-feat">' + featItems + '</ul>' : '') +
  '</div>';
}

function renderCards(list){
  var cards = list.map(function(v){
    var selected = state.selected.has(v.slug);
    var meta = modelMeta(v.pricing_model);
    var solPills = (v.solution_types || []).slice(0,4).map(function(s){
      return '<span class="solution-pill ' + solutionClass(s) + '">' + escapeHTML(s) + '</span>';
    }).join("");
    var allTiers = v.tiers || [];
    var visibleTiers = state.expandAll ? allTiers : allTiers.slice(0,2);
    var hiddenCount = allTiers.length - visibleTiers.length;
    var tiersHtml = visibleTiers.map(function(t){ return tierBoxHTML(t, false); }).join("");
    if(hiddenCount > 0){
      tiersHtml += '<button class="btn btn-soft" data-action="inspect" style="width:100%;justify-content:center;font-size:11px;padding:7px 10px"><i class="fa-solid fa-layer-group"></i> + ' + hiddenCount + ' more tier' + (hiddenCount === 1 ? '' : 's') + ' · view all</button>';
    }
    return '<div class="card ' + (selected ? 'selected' : '') + '" data-slug="' + escapeHTML(v.slug) + '">' +
      '<div class="card-head">' +
        '<div class="vendor-avatar ' + avatarClass(v.id) + '">' + avatarInitials(v.name) + '</div>' +
        '<div class="vendor-head">' +
          '<div class="vendor-name" title="' + escapeHTML(v.name) + '"><span class="vendor-title">' + highlight(v.name, state.search) + '</span></div>' +
          '<div class="vendor-meta"><a class="vendor-domain" href="https://' + escapeHTML(v.domain) + '" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> ' + escapeHTML(v.domain) + '</a><span class="vendor-id">#' + String(v.id).padStart(3,"0") + '</span></div>' +
        '</div>' +
        '<div class="card-head-right">' +
          '<span class="cat-badge ' + categoryClass(v.category) + '"><i class="fa-solid ' + categoryIcon(v.category) + '"></i> ' + escapeHTML(v.category) + '</span>' +
          '<span class="deployment-badge ' + escapeHTML(v.deployment) + '"><i class="fa-solid ' + deploymentIcon(v.deployment) + '"></i> ' + escapeHTML(deploymentLabel(v.deployment)) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="card-body">' +
        (solPills ? '<div style="display:flex;gap:6px;flex-wrap:wrap">' + solPills + '</div>' : '') +
        '<div class="pricing-summary-row">' +
          '<span class="model-badge ' + meta.cls + '"><i class="fa-solid ' + meta.icon + '"></i> ' + escapeHTML(meta.label) + '</span>' +
          ((v.pricing_model === "quote" || v.pricing_model === "free" || v.pricing_model === "bundled") ? '' : '<span class="entry-label">' + highlight(v.entry_label, state.search) + '</span>') +
        '</div>' +
        (v.pricing_note ? '<p class="pricing-note" title="' + escapeHTML(v.pricing_note) + '">' + highlight(v.pricing_note, state.search) + '</p>' : '') +
        '<div class="tier-list">' + tiersHtml + '</div>' +
        '<div class="card-meta">' +
          '<span class="verified"><i class="fa-solid fa-circle-check"></i> Verified ' + escapeHTML(niceDate(v.verified)) + '</span>' +
          '<a href="' + escapeHTML(v.pricing_url) + '" target="_blank" rel="noopener">Pricing source <i class="fa-solid fa-arrow-up-right-from-square"></i></a>' +
        '</div>' +
      '</div>' +
      '<div class="card-foot">' +
        '<button class="btn btn-soft ' + (selected ? 'active' : '') + '" data-action="compare"><i class="' + (selected ? 'fa-solid fa-check' : 'fa-solid fa-plus') + '"></i><span>' + (selected ? 'Selected' : 'Compare') + '</span></button>' +
        '<button class="btn btn-soft" data-action="inspect"><i class="fa-solid fa-magnifying-glass"></i><span>Inspect</span></button>' +
        '<a class="btn btn-outline-primary" href="' + escapeHTML(v.pricing_url) + '" target="_blank" rel="noopener" title="Open vendor pricing source"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>' +
      '</div>' +
    '</div>';
  }).join("");
  return '<div class="cards-grid">' + cards + '</div>';
}

function renderTable(list){
  var rows = list.map(function(v){
    var selected = state.selected.has(v.slug);
    var meta = modelMeta(v.pricing_model);
    var tierChips = (v.tiers || []).slice(0,4).map(function(t){
      var cls = t.kind === "free" ? "free" : (t.kind === "quote" ? "ent" : "");
      return '<span class="tier-chip ' + cls + '" title="' + escapeHTML(t.price) + '">' + escapeHTML(t.tier_name) + '</span>';
    }).join("");
    var solPills = (v.solution_types || []).slice(0,3).map(function(s){
      return '<span class="solution-pill ' + solutionClass(s) + '">' + escapeHTML(s) + '</span>';
    }).join("");
    return '<tr class="' + (selected ? 'selected' : '') + '" data-slug="' + escapeHTML(v.slug) + '">' +
      '<td class="check-cell"><input type="checkbox" data-action="compare" ' + (selected ? 'checked' : '') + ' aria-label="Compare ' + escapeHTML(v.name) + '"></td>' +
      '<td><div class="tbl-vendor"><div class="vendor-avatar ' + avatarClass(v.id) + '">' + avatarInitials(v.name) + '</div>' +
        '<div class="tbl-vendor-info"><div class="tbl-vendor-name">' + highlight(v.name, state.search) + '</div><div class="tbl-vendor-domain">' + escapeHTML(v.domain) + ' · #' + String(v.id).padStart(3,"0") + '</div></div></div></td>' +
      '<td><span class="cat-badge ' + categoryClass(v.category) + '">' + escapeHTML(v.category) + '</span></td>' +
      '<td><span class="model-badge ' + meta.cls + '">' + escapeHTML(meta.label) + '</span></td>' +
      '<td><div class="tbl-entry">' + highlight(v.entry_label, state.search) + '<small>' + (v.hasPublishedPrice ? "Published price" : (v.hasFree ? "Free / open" : "No public price")) + '</small></div></td>' +
      '<td><div class="tier-chips">' + tierChips + '</div></td>' +
      '<td><span class="deployment-badge ' + escapeHTML(v.deployment) + '" style="font-size:9px">' + escapeHTML(deploymentLabel(v.deployment)) + '</span></td>' +
      '<td><div class="solution-pills" style="max-width:240px">' + solPills + '</div></td>' +
      '<td><span style="font-size:10.5px;color:var(--success);font-weight:600">' + escapeHTML(niceDate(v.verified)) + '</span></td>' +
      '<td><div class="action-row">' +
        '<button class="icon-btn" data-action="inspect" title="Inspect"><i class="fa-solid fa-magnifying-glass"></i></button>' +
        '<a class="icon-btn" href="' + escapeHTML(v.pricing_url) + '" target="_blank" rel="noopener" title="Pricing source"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>' +
      '</div></td>' +
    '</tr>';
  }).join("");
  return '<div class="table-wrap"><div class="table-scroll"><table class="matrix">' +
    '<thead><tr><th style="width:36px"></th><th>Vendor</th><th>Category</th><th>Pricing model</th><th>Entry price</th><th>Tiers</th><th>Deployment</th><th>Solution types</th><th>Verified</th><th style="width:78px">Actions</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table></div></div>';
}

function render(){
  var filtered = getFiltered();
  var sorted = sortCompanies(filtered);
  refs.resultCount.innerHTML = 'Showing <strong>' + sorted.length + '</strong> of ' + DATASET.length + ' vendors';
  var filterCount = (state.search ? 1 : 0) + (state.category ? 1 : 0) + (state.solution ? 1 : 0) + (state.deployment ? 1 : 0) + (state.pricing ? 1 : 0);
  refs.activeBadge.style.display = filterCount > 0 ? "inline-flex" : "none";
  refs.activeBadgeText.textContent = filterCount + " active filter" + (filterCount !== 1 ? "s" : "");
  if(sorted.length === 0){
    refs.cardsViewContainer.innerHTML = "";
    refs.tableViewContainer.innerHTML = "";
    refs.emptyState.style.display = "flex";
  } else {
    refs.emptyState.style.display = "none";
    if(state.view === "cards"){
      refs.cardsViewContainer.innerHTML = renderCards(sorted);
      refs.tableViewContainer.innerHTML = "";
    } else {
      refs.tableViewContainer.innerHTML = renderTable(sorted);
      refs.cardsViewContainer.innerHTML = "";
    }
  }
  updateDock();
}

function showToast(msg, isErr){
  refs.toastMsg.textContent = msg;
  refs.toast.classList.toggle("err", !!isErr);
  var ico = refs.toast.querySelector("i");
  if(ico) ico.className = isErr ? "fa-solid fa-circle-exclamation" : "fa-solid fa-circle-check";
  refs.toast.classList.add("show");
  clearTimeout(refs.toast._t);
  refs.toast._t = setTimeout(function(){ refs.toast.classList.remove("show"); }, 2400);
}

function updateDock(){
  var ids = Array.from(state.selected);
  refs.compareCount.textContent = ids.length;
  refs.dockCount.textContent = ids.length;
  refs.dockOpen.disabled = ids.length < 2;
  refs.compareDock.classList.toggle("show", ids.length > 0);
  refs.dockChips.innerHTML = ids.map(function(slug){
    var v = DATASET.filter(function(c){ return c.slug === slug; })[0];
    if(!v) return "";
    return '<span class="dock-chip"><span class="mini-av ' + avatarClass(v.id) + '">' + avatarInitials(v.name) + '</span>' + escapeHTML(v.name) +
      '<button data-rm="' + escapeHTML(slug) + '" title="Remove"><i class="fa-solid fa-xmark"></i></button></span>';
  }).join("");
}

function toggleSelect(slug){
  if(state.selected.has(slug)) state.selected.delete(slug);
  else {
    if(state.selected.size >= 4){ showToast("Maximum 4 vendors · remove one to add another", true); return; }
    state.selected.add(slug);
  }
  render();
}

function clearSelection(){ state.selected.clear(); render(); }

function detailStat(label, val, cls){
  return '<div class="detail-stat"><div class="detail-stat-label">' + label + '</div><div class="detail-stat-val ' + (cls || '') + '">' + val + '</div></div>';
}

function openDetailModal(slug){
  var v = DATASET.filter(function(c){ return c.slug === slug; })[0];
  if(!v) return;
  var meta = modelMeta(v.pricing_model);
  var stats =
    detailStat("ID", "#" + String(v.id).padStart(3,"0")) +
    detailStat("Category", escapeHTML(v.category)) +
    detailStat("Pricing model", escapeHTML(meta.label), v.pricing_model === "free" ? "free" : (v.pricing_model === "quote" ? "custom" : "")) +
    detailStat("Entry", escapeHTML(v.entry_label)) +
    detailStat("Published price", v.hasPublishedPrice ? "Yes" : "No", v.hasPublishedPrice ? "free" : "") +
    detailStat("Free tier", v.hasFree ? "Yes" : "No", v.hasFree ? "free" : "") +
    detailStat("Tiers documented", String(v.tierCount)) +
    detailStat("Last verified", escapeHTML(niceDate(v.verified))) +
    (v.priceRecheck ? detailStat("Price link recheck", escapeHTML(niceDate(v.priceRecheck.checked)) + " · " + (v.priceRecheck.state === "ok" ? "HTTP " + v.priceRecheck.httpStatus + " OK" : "Blocked (" + v.priceRecheck.httpStatus + "), unverified"), v.priceRecheck.state === "ok" ? "free" : "custom") : "");
  var insightData = (typeof INSIGHTS !== "undefined" && INSIGHTS.marketUpdate) ? INSIGHTS.marketUpdate : null;
  var priceDelta = insightData ? (insightData.documentedPriceDeltas || []).filter(function(d){ return d.slug === v.slug; })[0] : null;
  var deltaHtml = priceDelta ? '<div class="detail-note"><strong>Documented December 2026 price correction.</strong> ' + escapeHTML(priceDelta.tier) + ": " + escapeHTML(priceDelta.change) + ". " + escapeHTML(priceDelta.note) + "</div>" : "";
  var recheckHtml = (v.priceRecheck && v.priceRecheck.state !== "ok") ? '<div class="detail-note"><strong>Published-price recheck.</strong> ' + escapeHTML(v.priceRecheck.note || "The pricing page blocked automated access on 30 December 2026; the price remains verified on 19 December 2026.") + "</div>" : "";
  var tiers = (v.tiers || []).map(function(t){ return tierBoxHTML(t, true).replace('class="tier-box ', 'class="detail-tier-card tier-box '); }).join("");
  var solList = (v.solution_types || []).map(function(s){
    return '<span class="solution-pill ' + solutionClass(s) + '">' + escapeHTML(s) + '</span>';
  }).join("");
  refs.detailModal.querySelector(".modal").innerHTML =
    '<div class="modal-head">' +
      '<div style="display:flex;align-items:center;gap:14px;flex:1;min-width:0">' +
        '<div class="vendor-avatar ' + avatarClass(v.id) + '" style="width:48px;height:48px;font-size:18px">' + avatarInitials(v.name) + '</div>' +
        '<div style="min-width:0"><h2>' + escapeHTML(v.name) + '</h2>' +
        '<p><i class="fa-solid fa-shapes"></i> ' + escapeHTML(v.category) + ' · #' + String(v.id).padStart(3,"0") + ' · verified ' + escapeHTML(niceDate(v.verified)) + '</p></div>' +
      '</div>' +
      '<button class="modal-close" data-close="detail"><i class="fa-solid fa-xmark"></i></button>' +
    '</div>' +
    '<div class="modal-body">' +
      '<div class="detail-grid">' + stats + '</div>' +
      '<div class="detail-note"><strong>Pricing note.</strong> ' + escapeHTML(v.pricing_note) + '</div>' +
      deltaHtml + recheckHtml +
      '<div class="detail-section"><div class="detail-section-title"><i class="fa-solid fa-layer-group"></i> Pricing &amp; tiers</div>' + tiers + '</div>' +
      '<div class="detail-section"><div class="detail-section-title"><i class="fa-solid fa-puzzle-piece"></i> Solution types &amp; deployment</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">' + (solList || '<span class="attr-mini">None specified</span>') + '</div>' +
        '<span class="deployment-badge ' + escapeHTML(v.deployment) + '"><i class="fa-solid ' + deploymentIcon(v.deployment) + '"></i> ' + escapeHTML(deploymentLabel(v.deployment)) + '</span>' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button class="btn btn-primary" data-copy-vendor="' + escapeHTML(v.slug) + '"><i class="fa-solid fa-copy"></i> Copy Vendor JSON</button>' +
        '<a class="btn btn-ghost" href="' + escapeHTML(v.pricing_url) + '" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> Vendor pricing source</a>' +
        '<button class="btn btn-outline-primary" data-toggle-cmp="' + escapeHTML(v.slug) + '"><i class="fa-solid fa-scale-balanced"></i> ' + (state.selected.has(v.slug) ? 'Remove from Compare' : 'Add to Compare') + '</button>' +
      '</div>' +
    '</div>';
  refs.detailModal.classList.add("show");
  refs.detailModal.setAttribute("aria-hidden","false");
  document.body.style.overflow = "hidden";
}

function closeDetailModal(){
  refs.detailModal.classList.remove("show");
  refs.detailModal.setAttribute("aria-hidden","true");
  document.body.style.overflow = "";
}

function closeInsightModal(){
  if(!refs.insightModal) return;
  refs.insightModal.classList.remove("show");
  refs.insightModal.setAttribute("aria-hidden","true");
  document.body.style.overflow = "";
}

function moneyCell(value){
  return value == null ? "n/a" : "$" + Number(value).toLocaleString("en-US", {maximumFractionDigits: 2});
}

function openInsightModal(){
  if(!refs.insightModal || typeof INSIGHTS === "undefined" || !INSIGHTS.marketUpdate) return;
  var m = INSIGHTS.marketUpdate;
  var cats = m.tierFeatureMatrix || [];
  var models = m.pricingModelMatrix || [];
  var deltas = m.documentedPriceDeltas || [];
  var restructures = m.otherDocumentedCorrections || [];
  var rc = m.publishedPriceRecheck || {};
  var stats =
    detailStat("Vendors indexed", String(m.vendorCount)) +
    detailStat("Categories", String(m.categoryCount)) +
    detailStat("Named tiers", String(m.tierCount)) +
    detailStat("Free / community", m.freeOrCommunityVendors + " (" + m.freeSharePct + "%)", "free") +
    detailStat("Published prices", m.publishedPriceVendors + " (" + m.numericEntryVendors + " numeric, " + m.fromRateVendors + " from-rates)") +
    detailStat("Quote only", m.quoteOnlyVendors + " (" + m.quoteSharePct + "%)", "custom") +
    detailStat("Median numeric entry", moneyCell(m.medianPublishedEntryMonthly)) +
    detailStat("Price links rechecked", rc.okCount + " of " + rc.vendorCount + " OK, " + rc.blockedCount + " blocked", rc.blockedCount ? "custom" : "free");
  var catRows = cats.map(function(r){
    var k = r.tierKinds || {};
    return "<tr><td><strong>" + escapeHTML(r.category) + "</strong></td><td class=\"num\">" + r.vendors + "</td><td class=\"num\">" + r.sharePct + "%</td><td class=\"num\">" + r.namedTiers + "</td><td class=\"num\">" + Number(r.averageTiersPerVendor).toFixed(2) + "</td><td class=\"num\">" + r.freeOrCommunityVendors + "</td><td class=\"num\">" + r.publishedPriceVendors + "</td><td class=\"num\">" + r.quoteOnlyVendors + "</td><td class=\"num\">" + (k.free || 0) + "</td><td class=\"num\">" + (k.fixed || 0) + "</td><td class=\"num\">" + (k.quote || 0) + "</td><td class=\"num\">" + moneyCell(r.medianPublishedEntryMonthly) + "</td></tr>";
  }).join("");
  var modelRows = models.map(function(r){
    return "<tr><td><strong>" + escapeHTML(r.model) + "</strong></td><td class=\"num\">" + r.vendors + "</td><td class=\"num\">" + r.sharePct + "%</td><td class=\"num\">" + r.namedTiers + "</td><td class=\"num\">" + Number(r.averageTiersPerVendor).toFixed(2) + "</td><td class=\"num\">" + r.freeOrCommunityVendors + "</td><td class=\"num\">" + r.publishedPriceVendors + "</td></tr>";
  }).join("");
  var deltaRows = deltas.length ? deltas.map(function(d){
    return "<tr><td><strong>" + escapeHTML(d.vendor) + "</strong></td><td>" + escapeHTML(d.tier) + "</td><td>" + escapeHTML(d.oldPrice) + "</td><td><strong>" + escapeHTML(d.newPrice) + "</strong></td><td class=\"wrap\">" + escapeHTML(d.note) + "</td></tr>";
  }).join("") : "<tr><td colspan=\"5\">No numeric price deltas are documented for this snapshot.</td></tr>";
  var blockedText = (rc.blockedVendors && rc.blockedVendors.length) ? rc.blockedVendors.join(", ") : "none";
  var restructureHtml = restructures.length ? '<div class="insight-callout"><strong>Other documented corrections without a numeric delta.</strong> ' + restructures.map(function(r){ return escapeHTML(r.vendor) + ": " + escapeHTML(r.note); }).join(" ") + "</div>" : "";
  refs.insightModal.querySelector(".modal").innerHTML =
    '<div class="modal-head"><div><h2>December 2026 market update &amp; tier matrix</h2><p>Derived from ' + m.vendorCount + ' vendor records verified ' + escapeHTML(niceDate(m.dataVerified)) + '; published-price links rechecked ' + escapeHTML(niceDate(rc.checked)) + '</p></div>' +
    '<button class="modal-close" data-close="insight"><i class="fa-solid fa-xmark"></i></button></div>' +
    '<div class="modal-body"><div class="detail-grid">' + stats + '</div>' +
    '<p class="insight-intro">Every figure below is computed from <code>data/dataset_dec2026.json</code> by <code>scripts/derive_insights.py</code>. No editorial estimates are added. The 30 December pass rechecked links only; vendor records keep their 19 December 2026 verification date. Blocked on 30 December: ' + escapeHTML(blockedText) + '.</p>' +
    '<div class="detail-section"><div class="detail-section-title"><i class="fa-solid fa-table-columns"></i> Tier feature matrix by category</div>' +
    '<div class="insight-table-wrap"><table class="insight-table"><thead><tr><th>Category</th><th class="num">Vendors</th><th class="num">Share</th><th class="num">Named tiers</th><th class="num">Avg tiers</th><th class="num">Free</th><th class="num">Published</th><th class="num">Quote only</th><th class="num">Free tiers</th><th class="num">Fixed tiers</th><th class="num">Quote tiers</th><th class="num">Median entry</th></tr></thead><tbody>' + catRows + '</tbody></table></div>' +
    '<p class="insight-intro">Median entry uses only vendors with a numeric monthly-equivalent price; n/a means no vendor in that category publishes one. The full 16-column matrix is in docs/MARKET-UPDATE-2026-12-30.md.</p></div>' +
    '<div class="detail-section"><div class="detail-section-title"><i class="fa-solid fa-tags"></i> Pricing model matrix</div>' +
    '<div class="insight-table-wrap"><table class="insight-table"><thead><tr><th>Pricing model</th><th class="num">Vendors</th><th class="num">Share</th><th class="num">Named tiers</th><th class="num">Avg tiers</th><th class="num">Free / community</th><th class="num">Published prices</th></tr></thead><tbody>' + modelRows + '</tbody></table></div></div>' +
    '<div class="detail-section"><div class="detail-section-title"><i class="fa-solid fa-arrow-trend-down"></i> Documented per-vendor price deltas</div>' +
    '<div class="insight-table-wrap"><table class="insight-table"><thead><tr><th>Vendor</th><th>Tier</th><th>Old figure</th><th>New figure</th><th>Documented note</th></tr></thead><tbody>' + deltaRows + '</tbody></table></div>' +
    restructureHtml +
    '<p class="insight-intro">Only corrections with documented old and new figures in a comparable unit appear in the delta table. Source: docs/PRICE-CHANGES.md and data/price_history_dec2026.json. Published prices change; confirm with the vendor before buying.</p></div>' +
    '</div>';
  refs.insightModal.classList.add("show");
  refs.insightModal.setAttribute("aria-hidden","false");
  document.body.style.overflow = "hidden";
}

function compareCell(v, key){
  if(key === "category") return '<span class="tier-cell"><strong>' + escapeHTML(v.category) + '</strong></span>';
  if(key === "model"){ var m = modelMeta(v.pricing_model); return '<span class="tier-cell"><strong>' + escapeHTML(m.label) + '</strong></span>'; }
  if(key === "entry") return '<span class="tier-cell"><strong>' + escapeHTML(v.entry_label) + '</strong></span>';
  if(key === "published") return '<span class="tier-cell ' + (v.hasPublishedPrice ? 'free' : '') + '"><strong>' + (v.hasPublishedPrice ? 'Yes' : 'No') + '</strong><small>' + (v.hasPublishedPrice ? 'Public price/rate listed' : 'No public list price') + '</small></span>';
  if(key === "free") return '<span class="tier-cell ' + (v.hasFree ? 'free' : '') + '"><strong>' + (v.hasFree ? 'Yes' : 'No') + '</strong><small>' + (v.hasFree ? 'Has a $0 tier' : 'Paid or quote only') + '</small></span>';
  if(key === "tiers") return '<span class="tier-cell">' + (v.tiers || []).map(function(t){
    return '<strong>' + escapeHTML(t.tier_name) + '</strong><small>' + escapeHTML(t.price) + (t.billing ? ' · ' + escapeHTML(t.billing) : '') + '</small>';
  }).join("") + '</span>';
  if(key === "note") return '<span class="tier-cell"><small style="font-size:11px;line-height:1.5">' + escapeHTML(v.pricing_note) + '</small></span>';
  if(key === "deployment") return '<span class="tier-cell"><strong>' + escapeHTML(deploymentLabel(v.deployment)) + '</strong></span>';
  if(key === "solutions") return '<span class="tier-cell">' + (v.solution_types || []).map(function(s){ return '<strong>' + escapeHTML(s) + '</strong>'; }).join("") + '</span>';
  if(key === "verified") return '<span class="tier-cell"><strong>' + escapeHTML(niceDate(v.verified)) + '</strong></span>';
  if(key === "source") return '<span class="tier-cell"><a href="' + escapeHTML(v.pricing_url) + '" target="_blank" rel="noopener" style="color:var(--primary);font-size:11px;font-weight:600;word-break:break-all">' + escapeHTML(v.pricing_url.replace(/^https?:\/\//,"").slice(0,48)) + (v.pricing_url.length > 56 ? '…' : '') + '</a></span>';
  return "";
}

function openCompareModal(){
  var ids = Array.from(state.selected);
  if(ids.length < 2) return;
  var cols = ids.map(function(slug){ return DATASET.filter(function(c){ return c.slug === slug; })[0]; }).filter(Boolean);
  var colsHtml = cols.map(function(v){
    return '<th><div class="vendor-avatar ' + avatarClass(v.id) + '" style="width:38px;height:38px;font-size:13px;display:inline-flex">' + avatarInitials(v.name) + '</div>' +
      '<span class="vendor-name">' + escapeHTML(v.name) + '</span><span class="vendor-domain">' + escapeHTML(v.domain) + '</span></th>';
  }).join("");
  var rows = [
    ["Category","category"], ["Pricing model","model"], ["Entry price","entry"], ["Published paid price","published"],
    ["Free tier","free"], ["Tiers & prices","tiers"], ["Pricing note","note"], ["Deployment","deployment"],
    ["Solution types","solutions"], ["Last verified","verified"], ["Pricing source","source"]
  ];
  var rowsHtml = rows.map(function(r){
    return '<tr><td>' + r[0] + '</td>' + cols.map(function(v){ return '<td>' + compareCell(v, r[1]) + '</td>'; }).join("") + '</tr>';
  }).join("");
  refs.compareModal.querySelector(".modal").innerHTML =
    '<div class="modal-head"><div><h2>Side-by-Side Comparison Matrix</h2><p>' + cols.length + ' vendors · ' + cols.map(function(c){ return escapeHTML(c.name); }).join(" · ") + '</p></div>' +
    '<button class="modal-close" data-close="compare"><i class="fa-solid fa-xmark"></i></button></div>' +
    '<div class="modal-body"><div class="compare-matrix-wrap"><table class="compare-matrix"><thead><tr><th>Attribute</th>' + colsHtml + '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
    '<div class="modal-actions" style="margin-top:18px"><button class="btn btn-primary" data-copy-cmp><i class="fa-solid fa-copy"></i> Copy Comparison JSON</button>' +
    '<button class="btn btn-ghost" data-export-cmp><i class="fa-solid fa-file-csv"></i> Export Comparison CSV</button></div></div>';
  refs.compareModal.classList.add("show");
  refs.compareModal.setAttribute("aria-hidden","false");
  document.body.style.overflow = "hidden";
}

function closeCompareModal(){
  refs.compareModal.classList.remove("show");
  refs.compareModal.setAttribute("aria-hidden","true");
  document.body.style.overflow = "";
}

function csvCell(c){
  var s = String(c == null ? "" : c);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g,'""') + '"' : s;
}

function downloadCSV(rows, filename){
  var csv = rows.map(function(r){ return r.map(csvCell).join(","); }).join("\n");
  var blob = new Blob([csv], {type:"text/csv;charset=utf-8;"});
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

function exportCSV(){
  var rows = [["ID","Name","Domain","Category","Pricing Model","Entry Label","Published Price","Has Free","Has Enterprise","Min Paid Monthly USD","Tiers (Name | Price | Billing | Kind | Features)","Pricing Note","Solution Types","Deployment","Verified","Source URL"]];
  DATASET.forEach(function(v){
    var tiersStr = (v.tiers || []).map(function(t){
      return t.tier_name + " | " + t.price + " | " + t.billing + " | " + t.kind + " | " + (t.features || []).join("; ");
    }).join(" || ");
    rows.push([v.id, v.name, v.domain, v.category, v.pricing_model, v.entry_label, v.hasPublishedPrice ? "Y" : "N", v.hasFree ? "Y" : "N", v.hasEnterprise ? "Y" : "N", v.minPaidPrice == null ? "" : v.minPaidPrice, tiersStr, v.pricing_note, (v.solution_types || []).join("; "), v.deployment, v.verified, v.pricing_url]);
  });
  downloadCSV(rows, "cti-vendors-dec2026-" + new Date().toISOString().slice(0,10) + ".csv");
  showToast("CSV exported · " + DATASET.length + " vendors");
}

async function copyJSON(data, label){
  var text = JSON.stringify(data, null, 2);
  try {
    await navigator.clipboard.writeText(text);
    showToast(label + " copied to clipboard");
  } catch(e) {
    var ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); showToast(label + " copied to clipboard"); }
    catch(_) { showToast("Copy failed · use Ctrl+C", true); }
    ta.remove();
  }
}

function copyFullJSON(){ copyJSON(DATASET, "Full JSON (" + DATASET.length + " vendors)"); }

function copyVendorJSON(slug){
  var v = DATASET.filter(function(c){ return c.slug === slug; })[0];
  if(v) copyJSON(v, v.name + " JSON");
}

function populateDropdowns(){
  refs.categorySelect.innerHTML = '<option value="">All Categories</option>' + CATEGORIES.map(function(c){ return '<option value="' + escapeHTML(c) + '">' + escapeHTML(c) + '</option>'; }).join("");
  refs.solutionSelect.innerHTML = '<option value="">All Solution Types</option>' + SOLUTION_TYPES.map(function(s){ return '<option value="' + escapeHTML(s.key) + '">' + escapeHTML(s.key) + '</option>'; }).join("");
  refs.deploymentSelect.innerHTML = '<option value="">All Deployment Models</option>' + DEPLOYMENT_TYPES.map(function(d){ return '<option value="' + escapeHTML(d.key) + '">' + escapeHTML(d.label) + '</option>'; }).join("");
}

function populateChipFilters(){
  var chips = [
    ["free","Free / open source"],
    ["published","Published paid prices"],
    ["quote","Quote only"],
    ["bundle","Included in bundle"]
  ];
  refs.quickPricingChips.innerHTML = chips.map(function(c){
    return '<button class="chip ' + (state.pricing === c[0] ? 'active' : '') + '" data-pricing="' + c[0] + '"><i class="fa-solid ' + (c[0] === 'free' ? 'fa-gift' : c[0] === 'published' ? 'fa-tag' : c[0] === 'quote' ? 'fa-file-signature' : 'fa-link') + '"></i> ' + c[1] + '</button>';
  }).join("");
}

function attachEvents(){
  refs.searchInput.addEventListener("input", function(e){
    state.search = e.target.value;
    refs.searchClear.classList.toggle("show", state.search.length > 0);
    render();
  });
  refs.searchClear.addEventListener("click", function(){
    refs.searchInput.value = ""; state.search = ""; refs.searchClear.classList.remove("show"); render();
  });
  refs.categorySelect.addEventListener("change", function(e){ state.category = e.target.value; render(); });
  refs.solutionSelect.addEventListener("change", function(e){ state.solution = e.target.value; render(); });
  refs.deploymentSelect.addEventListener("change", function(e){ state.deployment = e.target.value; render(); });
  refs.pricingSelect.addEventListener("change", function(e){ state.pricing = e.target.value; populateChipFilters(); render(); });
  refs.sortSelect.addEventListener("change", function(e){ state.sort = e.target.value; render(); });
  refs.viewCards.addEventListener("click", function(){ setView("cards"); });
  refs.viewTable.addEventListener("click", function(){ setView("table"); });
  refs.expandAllToggle.addEventListener("change", function(e){ state.expandAll = e.target.checked; render(); });
  refs.resetFiltersBtn.addEventListener("click", resetFilters);
  refs.exportCsvBtn.addEventListener("click", exportCSV);
  refs.copyJsonBtn.addEventListener("click", copyFullJSON);
  if(refs.marketOpenBtn) refs.marketOpenBtn.addEventListener("click", openInsightModal);
  refs.compareBtn.addEventListener("click", openCompareModal);
  refs.dockOpen.addEventListener("click", openCompareModal);
  refs.dockClear.addEventListener("click", clearSelection);
  refs.quickPricingChips.addEventListener("click", function(e){
    var btn = e.target.closest("[data-pricing]");
    if(!btn) return;
    state.pricing = (state.pricing === btn.dataset.pricing) ? "" : btn.dataset.pricing;
    refs.pricingSelect.value = state.pricing;
    populateChipFilters(); render();
  });
  refs.dockChips.addEventListener("click", function(e){
    var rm = e.target.closest("[data-rm]");
    if(rm){ e.stopPropagation(); state.selected.delete(rm.dataset.rm); render(); }
  });
  document.body.addEventListener("click", function(e){
    var closeBtn = e.target.closest("[data-close]");
    if(closeBtn){
      if(closeBtn.dataset.close === "detail") closeDetailModal();
      if(closeBtn.dataset.close === "compare") closeCompareModal();
      if(closeBtn.dataset.close === "insight") closeInsightModal();
      return;
    }
    if(e.target.closest("a")) return;
    var copyVendor = e.target.closest("[data-copy-vendor]");
    var copyCmp = e.target.closest("[data-copy-cmp]");
    var exportCmp = e.target.closest("[data-export-cmp]");
    var toggleCmp = e.target.closest("[data-toggle-cmp]");
    var action = e.target.closest("[data-action]");
    if(copyVendor){ copyVendorJSON(copyVendor.dataset.copyVendor); return; }
    if(copyCmp){
      var ids = Array.from(state.selected);
      copyJSON(ids.map(function(s){ return DATASET.filter(function(c){ return c.slug === s; })[0]; }), "Comparison JSON");
      return;
    }
    if(exportCmp){
      var cols = Array.from(state.selected).map(function(s){ return DATASET.filter(function(c){ return c.slug === s; })[0]; }).filter(Boolean);
      var lines = [["Vendor","Category","Pricing Model","Entry Price","Published Price","Free Tier","Tiers","Pricing Note","Deployment","Solution Types","Verified","Source"]];
      cols.forEach(function(v){
        lines.push([v.name, v.category, v.pricing_model, v.entry_label, v.hasPublishedPrice ? "Y" : "N", v.hasFree ? "Y" : "N",
          (v.tiers || []).map(function(t){ return t.tier_name + ": " + t.price + " (" + t.billing + ")"; }).join(" || "),
          v.pricing_note, v.deployment, (v.solution_types || []).join("; "), v.verified, v.pricing_url]);
      });
      downloadCSV(lines, "cti-comparison-dec2026.csv");
      showToast("Comparison CSV exported");
      return;
    }
    if(toggleCmp){
      var slug = toggleCmp.dataset.toggleCmp;
      toggleSelect(slug);
      openDetailModal(slug);
      return;
    }
    if(action){
      var row = e.target.closest("[data-slug]");
      if(!row) return;
      if(action.dataset.action === "compare") toggleSelect(row.dataset.slug);
      else if(action.dataset.action === "inspect") openDetailModal(row.dataset.slug);
      return;
    }
    var row2 = e.target.closest("[data-slug]");
    if(row2) openDetailModal(row2.dataset.slug);
  });
  refs.compareModal.addEventListener("click", function(e){ if(e.target === refs.compareModal) closeCompareModal(); });
  refs.detailModal.addEventListener("click", function(e){ if(e.target === refs.detailModal) closeDetailModal(); });
  if(refs.insightModal) refs.insightModal.addEventListener("click", function(e){ if(e.target === refs.insightModal) closeInsightModal(); });
  document.addEventListener("keydown", function(e){
    if(e.key === "Escape"){
      if(refs.insightModal && refs.insightModal.classList.contains("show")) closeInsightModal();
      else if(refs.detailModal.classList.contains("show")) closeDetailModal();
      else if(refs.compareModal.classList.contains("show")) closeCompareModal();
    }
  });
}

function setView(v){
  state.view = v;
  refs.viewCards.classList.toggle("active", v === "cards");
  refs.viewTable.classList.toggle("active", v === "table");
  refs.viewCards.setAttribute("aria-pressed", v === "cards");
  refs.viewTable.setAttribute("aria-pressed", v === "table");
  render();
}

function resetFilters(){
  state.search = ""; state.category = ""; state.solution = ""; state.deployment = ""; state.pricing = ""; state.sort = "default";
  refs.searchInput.value = ""; refs.searchClear.classList.remove("show");
  refs.categorySelect.value = ""; refs.solutionSelect.value = ""; refs.deploymentSelect.value = "";
  refs.pricingSelect.value = ""; refs.sortSelect.value = "default";
  populateChipFilters(); render(); showToast("Filters reset");
}

function init(){
  if(window.innerWidth <= 1120){ var eds = document.querySelectorAll(".edition-card"); for(var i=0;i<eds.length;i++){ eds[i].removeAttribute("open"); } }
  populateDropdowns(); populateChipFilters(); renderKPIs(); attachEvents(); render();
  refs.footerMeta.textContent = "Loaded · " + DATASET.length + " vendors verified 19 Dec 2026 · " + SUMMARY.has_published_price + " published prices/from-rates rechecked 30 Dec 2026";
  console.log("CTI Directory December 2026 edition ready:", DATASET.length, "vendors");
}

window.CTI = { resetFilters:resetFilters, exportCSV:exportCSV, copyFullJSON:copyFullJSON, openDetailModal:openDetailModal, openCompareModal:openCompareModal, openInsightModal:openInsightModal, toggleSelect:toggleSelect, clearSelection:clearSelection };

if(document.readyState === "loading"){ document.addEventListener("DOMContentLoaded", init); } else { init(); }

