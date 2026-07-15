/* =====================================================
   WMS Pro — app.js  (Professional Edition)
   Full CRUD · Advanced Search · Sort · Low Stock
   ===================================================== */

var LOW_STOCK_LIMIT = 10;

// ── AUTH ─────────────────────────────────────────────
function getToken() { return localStorage.getItem('wms_token'); }

function logout() {
  localStorage.removeItem('wms_token');
  localStorage.removeItem('wms_user');
  window.location.href = '/login';
}

async function authFetch(url, opts) {
  opts = opts || {};
  try {
    var r = await fetch(url, Object.assign({}, opts, {
      headers: Object.assign({
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + getToken()
      }, opts.headers || {})
    }));
    if (r.status === 401) { logout(); return null; }
    return r;
  } catch(e) {
    console.error('Request failed:', url, e);
    return null;
  }
}

// ── SECTION CONFIG ────────────────────────────────────
var SECTIONS = {
  products: {
    label:'PRODUCTS', api:'/api/products', pk:'product_id',
    columns:['product_id','product_name','category_name','supplier_name','price','stock_quantity','expiry_date'],
    headers:['ID','Product Name','Category','Supplier','Price','Stock Qty','Expiry Date'],
    fields:[
      {name:'product_name',   label:'Product Name', type:'text',   required:true},
      {name:'category_id',    label:'Category',     type:'select', source:'/api/categories', valKey:'category_id', labelKey:'category_name', required:true},
      {name:'supplier_id',    label:'Supplier',     type:'select', source:'/api/suppliers',  valKey:'supplier_id',  labelKey:'supplier_name',  required:true},
      {name:'price',          label:'Price ($)',    type:'number', step:'0.01'},
      {name:'stock_quantity', label:'Stock Qty',    type:'number'},
      {name:'expiry_date',    label:'Expiry Date',  type:'date'}
    ],
    filters:[
      {type:'select-api', key:'category_name', label:'All Categories', source:'/api/categories', labelKey:'category_name'},
      {type:'select-api', key:'supplier_name', label:'All Suppliers',  source:'/api/suppliers',  labelKey:'supplier_name'},
      {type:'select-opt', key:'__stock',       label:'Stock Status',   options:['All','Low Stock','Out of Stock','In Stock']}
    ]
  },
  categories:{
    label:'CATEGORIES', api:'/api/categories', pk:'category_id',
    columns:['category_id','category_name','description'],
    headers:['ID','Category Name','Description'],
    fields:[
      {name:'category_name', label:'Category Name', type:'text', required:true},
      {name:'description',   label:'Description',   type:'text'}
    ], filters:[]
  },
  suppliers:{
    label:'SUPPLIERS', api:'/api/suppliers', pk:'supplier_id',
    columns:['supplier_id','supplier_name','phone','email','address'],
    headers:['ID','Supplier Name','Phone','Email','Address'],
    fields:[
      {name:'supplier_name', label:'Supplier Name', type:'text',  required:true},
      {name:'phone',         label:'Phone',         type:'text'},
      {name:'email',         label:'Email',         type:'email'},
      {name:'address',       label:'Address',       type:'text'}
    ], filters:[]
  },
  customers:{
    label:'CUSTOMERS', api:'/api/customers', pk:'customer_id',
    columns:['customer_id','customer_name','phone','email','address'],
    headers:['ID','Customer Name','Phone','Email','Address'],
    fields:[
      {name:'customer_name', label:'Customer Name', type:'text',  required:true},
      {name:'phone',         label:'Phone',         type:'text'},
      {name:'email',         label:'Email',         type:'email'},
      {name:'address',       label:'Address',       type:'text'}
    ], filters:[]
  },
  employees:{
    label:'EMPLOYEES', api:'/api/employees', pk:'employee_id',
    columns:['employee_id','employee_name','position','salary','phone','email'],
    headers:['ID','Employee Name','Position','Salary','Phone','Email'],
    fields:[
      {name:'employee_name', label:'Employee Name', type:'text',   required:true},
      {name:'position',      label:'Position',      type:'text'},
      {name:'salary',        label:'Salary ($)',    type:'number', step:'0.01'},
      {name:'phone',         label:'Phone',         type:'text'},
      {name:'email',         label:'Email',         type:'email'}
    ],
    filters:[
      {type:'select-opt', key:'position', label:'All Positions',
       options:['All','Warehouse Manager','Logistics Officer','Staff','Admin']}
    ]
  },
  orders:{
    label:'ORDERS', api:'/api/orders', pk:'order_id',
    columns:['order_id','customer_name','employee_name','order_date','total_amount','status'],
    headers:['ID','Customer','Employee','Order Date','Total','Status'],
    fields:[
      {name:'customer_id',  label:'Customer',     type:'select', source:'/api/customers', valKey:'customer_id', labelKey:'customer_name', required:true},
      {name:'employee_id',  label:'Employee',     type:'select', source:'/api/employees', valKey:'employee_id', labelKey:'employee_name', required:true},
      {name:'order_date',   label:'Order Date',   type:'date',   required:true},
      {name:'total_amount', label:'Total Amount', type:'number', step:'0.01'},
      {name:'status',       label:'Status',       type:'select', options:['Pending','Processing','Completed','Cancelled']}
    ],
    filters:[
      {type:'select-opt', key:'status', label:'All Statuses', options:['All','Pending','Processing','Completed','Cancelled']},
      {type:'date-range', keyFrom:'order_date_from', keyTo:'order_date_to', col:'order_date', label:'Date'}
    ]
  },
  shipments:{
    label:'SHIPMENTS', api:'/api/shipments', pk:'shipment_id',
    columns:['shipment_id','order_id','customer_name','shipment_date','delivery_date','shipment_status'],
    headers:['ID','Order','Customer','Ship Date','Delivery Date','Status'],
    fields:[
      {name:'order_id',        label:'Order ID',      type:'number', required:true},
      {name:'shipment_date',   label:'Shipment Date', type:'date'},
      {name:'delivery_date',   label:'Delivery Date', type:'date'},
      {name:'shipment_status', label:'Status',        type:'select', options:['Pending','In Transit','Delivered','Returned']}
    ],
    filters:[
      {type:'select-opt', key:'shipment_status', label:'All Statuses', options:['All','Pending','In Transit','Delivered','Returned']},
      {type:'date-range', keyFrom:'shipment_date_from', keyTo:'shipment_date_to', col:'shipment_date', label:'Date'}
    ]
  },
  inventory:{
    label:'INVENTORY', api:'/api/inventory', pk:'inventory_id',
    columns:['inventory_id','product_name','warehouse_location','quantity','last_updated'],
    headers:['ID','Product','Location','Quantity','Last Updated'],
    fields:[
      {name:'product_id',         label:'Product',  type:'select', source:'/api/products', valKey:'product_id', labelKey:'product_name', required:true},
      {name:'warehouse_location', label:'Location', type:'text'},
      {name:'quantity',           label:'Quantity', type:'number'}
    ],
    filters:[
      {type:'text-filter', key:'warehouse_location', label:'Filter location...'}
    ]
  }
};

// ── STATE ─────────────────────────────────────────────
var curSection   = 'dashboard';
var curData      = [];
var filteredData = [];
var editId       = null;
var modalMode    = 'add';
var sortCol      = null;
var sortDir      = 'asc';

// ── INIT ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function() {
  if (!getToken()) { window.location.href = '/login'; return; }

  try {
    var u = JSON.parse(localStorage.getItem('wms_user') || '{}');
    var el = document.getElementById('user-display');
    if (el && u.username) el.textContent = u.username;
  } catch(e) {}

  updateClock();
  setInterval(updateClock, 1000);

  document.querySelectorAll('.nav-btn').forEach(function(b) {
    b.addEventListener('click', function() { switchSection(b.dataset.section); });
  });

  loadDashboard();
});

function updateClock() {
  var el = document.getElementById('current-time');
  if (el) {
    var t = new Date();
    el.textContent = t.toLocaleTimeString('en-GB');
  }
}

// ── NAVIGATION ────────────────────────────────────────
function switchSection(sec) {
  document.querySelectorAll('.nav-btn').forEach(function(b) { b.classList.remove('active'); });
  var btn = document.querySelector('[data-section="' + sec + '"]');
  if (btn) btn.classList.add('active');

  var pg = document.getElementById('page-title');
  if (pg) pg.textContent = sec.charAt(0).toUpperCase() + sec.slice(1);

  var addBtn = document.getElementById('add-btn');

  if (sec === 'dashboard') {
    document.getElementById('section-dashboard').classList.add('active');
    document.getElementById('section-table').classList.remove('active');
    if (addBtn) addBtn.style.display = 'none';
    loadDashboard();
  } else {
    document.getElementById('section-dashboard').classList.remove('active');
    document.getElementById('section-table').classList.add('active');
    if (addBtn) addBtn.style.display = 'flex';
    curSection = sec;
    sortCol = null; sortDir = 'asc';
    buildFilters(sec);
    loadTable(sec);
  }
}

// ── DASHBOARD ─────────────────────────────────────────
function loadDashboard() {
  ['products','orders','customers','inventory','shipments','employees'].forEach(function(k) {
    authFetch('/api/' + k).then(function(r) {
      if (!r) return;
      r.json().then(function(d) {
        var el = document.getElementById('count-' + k);
        if (el) el.textContent = Array.isArray(d) ? d.length : '—';
      });
    });
  });

  // Recent orders mini table
  var wrap = document.getElementById('recent-orders-table');
  authFetch('/api/orders').then(function(r) {
    if (!r) { if(wrap) wrap.innerHTML='<div class="dash-loading">Could not load</div>'; return; }
    r.json().then(function(orders) {
      if (!orders.length) { if(wrap) wrap.innerHTML='<div class="dash-loading">No orders yet</div>'; return; }
      var rows = orders.slice(0,7).map(function(o) {
        return '<tr>' +
          '<td><span class="mono-id">#' + o.order_id + '</span></td>' +
          '<td style="color:var(--text)">' + (o.customer_name||'—') + '</td>' +
          '<td style="font-family:var(--f-mono);font-size:12px">' + fmtDate(o.order_date) + '</td>' +
          '<td style="font-family:var(--f-mono)">$' + Number(o.total_amount||0).toFixed(2) + '</td>' +
          '<td>' + sBadge(o.status) + '</td>' +
        '</tr>';
      }).join('');
      if (wrap) wrap.innerHTML =
        '<table class="mini-tbl"><thead><tr>' +
        '<th>ID</th><th>CUSTOMER</th><th>DATE</th><th>TOTAL</th><th>STATUS</th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table>';
    });
  });

  loadLowStock();
}

function loadLowStock() {
  var wrap = document.getElementById('low-stock-table');
  authFetch('/api/products').then(function(r) {
    if (!r) return;
    r.json().then(function(prods) {
      var low = prods.filter(function(p){ return Number(p.stock_quantity) <= LOW_STOCK_LIMIT; });

      // Update badges
      var badge = document.getElementById('stock-badge');
      var cnt   = document.getElementById('low-stock-count');
      var pill  = document.getElementById('alert-pill');
      var pillC = document.getElementById('alert-pill-count');

      if (badge) { badge.textContent=low.length; badge.style.display=low.length?'flex':'none'; }
      if (cnt)   cnt.textContent = low.length;
      if (pill)  pill.style.display = low.length ? 'flex' : 'none';
      if (pillC) pillC.textContent  = low.length;

      if (!wrap) return;
      if (!low.length) { wrap.innerHTML='<div class="ok-state">✓ All products well stocked</div>'; return; }

      var rows = low.map(function(p) {
        var qty   = Number(p.stock_quantity);
        var isOut = qty === 0;
        var cls   = isOut ? 'b-red' : 'b-amber';
        var lbl   = isOut ? 'OUT OF STOCK' : 'LOW STOCK';
        return '<tr>' +
          '<td><span class="mono-id">#' + p.product_id + '</span></td>' +
          '<td style="font-weight:600;color:var(--text)">' + p.product_name + '</td>' +
          '<td style="font-family:var(--f-mono);font-weight:700;color:' + (isOut?'#fca5a5':'#fcd34d') + '">' + qty + '</td>' +
          '<td><span class="badge ' + cls + '">' + lbl + '</span></td>' +
        '</tr>';
      }).join('');
      wrap.innerHTML =
        '<table class="mini-tbl"><thead><tr>' +
        '<th>ID</th><th>PRODUCT</th><th>QTY</th><th>STATUS</th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table>';
    });
  });
}

// ── FILTERS ───────────────────────────────────────────
function buildFilters(sec) {
  var cfg   = SECTIONS[sec];
  var slots = document.getElementById('filter-slots');
  if (!slots) return;
  slots.innerHTML = '';
  var inp = document.getElementById('search-input');
  if (inp) inp.value = '';
  if (!cfg.filters || !cfg.filters.length) return;

  cfg.filters.forEach(function(f) {
    if (f.type === 'select-api') {
      var s = mkEl('select','f-select','filter-'+f.key);
      s.innerHTML = '<option value="">' + f.label + '</option>';
      s.onchange = applyFilters;
      slots.appendChild(s);
      authFetch(f.source).then(function(r){if(!r)return;r.json().then(function(d){
        d.forEach(function(o){
          var op=document.createElement('option');
          op.value=o[f.labelKey]; op.textContent=o[f.labelKey]; s.appendChild(op);
        });
      });});
    } else if (f.type === 'select-opt') {
      var s2 = mkEl('select','f-select','filter-'+f.key);
      s2.innerHTML = f.options.map(function(o){
        return '<option value="'+o+'">'+o+'</option>';
      }).join('');
      s2.onchange = applyFilters;
      slots.appendChild(s2);
    } else if (f.type === 'date-range') {
      var lbl = document.createElement('span');
      lbl.className='f-label'; lbl.textContent = f.label+' from:';
      slots.appendChild(lbl);
      var d1 = mkEl('input','f-input','filter-'+f.keyFrom);
      d1.type='date'; d1.onchange=applyFilters;
      slots.appendChild(d1);
      var lbl2=document.createElement('span');
      lbl2.className='f-label'; lbl2.textContent='to:';
      slots.appendChild(lbl2);
      var d2=mkEl('input','f-input','filter-'+f.keyTo);
      d2.type='date'; d2.onchange=applyFilters;
      slots.appendChild(d2);
    } else if (f.type === 'text-filter') {
      var t=mkEl('input','f-input','filter-'+f.key);
      t.placeholder=f.label; t.oninput=applyFilters;
      slots.appendChild(t);
    }
  });
}

function mkEl(tag, cls, id) {
  var el=document.createElement(tag);
  el.className=cls; el.id=id; return el;
}

function applyFilters() {
  var cfg = SECTIONS[curSection];
  var q   = (document.getElementById('search-input').value||'').toLowerCase().trim();

  var result = curData.filter(function(row) {
    // Text search
    if (q && !cfg.columns.some(function(c){
      return String(row[c]!==null&&row[c]!==undefined?row[c]:'').toLowerCase().includes(q);
    })) return false;

    // Advanced filters
    if (!cfg.filters) return true;
    for (var i=0;i<cfg.filters.length;i++) {
      var f=cfg.filters[i];

      if (f.type==='select-api' || f.type==='select-opt') {
        var el=document.getElementById('filter-'+f.key);
        if (!el||!el.value) continue;
        var v=el.value;
        if (v==='All'||v.startsWith('All ')) continue;
        // Special stock filter
        if (f.key==='__stock') {
          var qty=Number(row.stock_quantity);
          if (v==='Out of Stock'&&qty!==0) return false;
          if (v==='Low Stock'&&(qty===0||qty>LOW_STOCK_LIMIT)) return false;
          if (v==='In Stock'&&qty<=LOW_STOCK_LIMIT) return false;
          continue;
        }
        // Position filter
        if (f.key==='position') {
          if (row.position!==v) return false; continue;
        }
        if (f.key==='status'||f.key==='shipment_status') {
          if (row[f.key]!==v) return false; continue;
        }
        // Generic column match
        if (String(row[f.key]||'').toLowerCase()!==v.toLowerCase()) return false;

      } else if (f.type==='date-range') {
        var fromEl=document.getElementById('filter-'+f.keyFrom);
        var toEl  =document.getElementById('filter-'+f.keyTo);
        var rv=row[f.col];
        if (fromEl&&fromEl.value&&rv&&new Date(rv)<new Date(fromEl.value)) return false;
        if (toEl  &&toEl.value  &&rv&&new Date(rv)>new Date(toEl.value))   return false;

      } else if (f.type==='text-filter') {
        var el2=document.getElementById('filter-'+f.key);
        if (!el2||!el2.value) continue;
        if (!String(row[f.key]||'').toLowerCase().includes(el2.value.toLowerCase())) return false;
      }
    }
    return true;
  });

  filteredData = result;
  showResultsBar(result.length, curData.length);
  renderTable(cfg, result);
}

function resetFilters() {
  var cfg=SECTIONS[curSection];
  var si=document.getElementById('search-input');
  if(si) si.value='';
  if(cfg.filters) cfg.filters.forEach(function(f){
    ['filter-'+f.key,'filter-'+(f.keyFrom||''),'filter-'+(f.keyTo||'')].forEach(function(id){
      var el=document.getElementById(id); if(el) el.value='';
    });
  });
  filteredData=curData.slice();
  showResultsBar(curData.length,curData.length);
  renderTable(cfg,curData);
}

function showResultsBar(shown,total) {
  var el=document.getElementById('results-bar');
  if(el) el.textContent = shown===total
    ? 'Showing all '+total+' records'
    : 'Showing '+shown+' of '+total+' records';
}

// ── TABLE ─────────────────────────────────────────────
async function loadTable(sec) {
  var cfg=SECTIONS[sec];
  var wrap=document.getElementById('main-table-wrap');
  if(wrap) wrap.innerHTML='<div class="dash-loading">Loading data...</div>';
  var r=await authFetch(cfg.api);
  if(!r){if(wrap)wrap.innerHTML='<div class="empty-state">Failed to load data</div>';return;}
  curData=await r.json();
  filteredData=curData.slice();
  showResultsBar(curData.length,curData.length);
  renderTable(cfg,curData);
}

function renderTable(cfg,data) {
  var wrap=document.getElementById('main-table-wrap');
  if(!wrap) return;
  if(!data||!data.length){
    wrap.innerHTML='<div class="empty-state">No records found. Click "Add New Record" to get started.</div>';
    return;
  }

  var thead=cfg.headers.map(function(h,i){
    var col=cfg.columns[i];
    var cls=sortCol===col?(sortDir==='asc'?'sort-asc':'sort-desc'):'';
    return '<th class="'+cls+'" onclick="sortBy(\''+col+'\')">'+h+'</th>';
  }).join('')+'<th>ACTIONS</th>';

  var rows=data.map(function(row){
    var rowCls='';
    if(cfg.pk==='product_id'){
      var q=Number(row.stock_quantity);
      if(q===0)               rowCls='row-danger';
      else if(q<=LOW_STOCK_LIMIT) rowCls='row-warn';
    }

    var cells=cfg.columns.map(function(col){
      var v=row[col];
      // IDs
      if(col.endsWith('_id')) return '<td><span class="mono-id">#'+(v||'—')+'</span></td>';
      // Stock
      if(col==='stock_quantity'){
        var qty=Number(v);
        var sc=qty===0?'#fca5a5':qty<=LOW_STOCK_LIMIT?'#fcd34d':'#6ee7b7';
        var icon=qty<=LOW_STOCK_LIMIT?'⚠ ':'';
        return '<td style="font-family:var(--f-mono);font-weight:700;color:'+sc+'">'+icon+qty+'</td>';
      }
      if(col==='status')          return '<td>'+sBadge(v)+'</td>';
      if(col==='shipment_status') return '<td>'+shBadge(v)+'</td>';
      if(col.includes('date')||col.includes('Date'))
        return '<td style="font-family:var(--f-mono);font-size:12px">'+fmtDate(v)+'</td>';
      if(col==='price'||col==='total_amount'||col==='salary')
        return '<td style="font-family:var(--f-mono)">'+( v!==null?'$'+Number(v).toFixed(2):'—')+'</td>';
      return '<td>'+(v!==null&&v!==undefined?v:'—')+'</td>';
    }).join('');

    var id=row[cfg.pk];
    return '<tr class="'+rowCls+'">'+cells+
      '<td>'+
        '<button class="act-edit" onclick="openModal(\'edit\','+id+')">Edit</button>'+
        '<button class="act-del"  onclick="deleteRecord('+id+')">Delete</button>'+
      '</td></tr>';
  }).join('');

  wrap.innerHTML='<table><thead><tr>'+thead+'</tr></thead><tbody>'+rows+'</tbody></table>';
}

// ── SORT ──────────────────────────────────────────────
function sortBy(col) {
  if(sortCol===col) sortDir=sortDir==='asc'?'desc':'asc';
  else { sortCol=col; sortDir='asc'; }
  var data=(filteredData.length?filteredData:curData).slice();
  data.sort(function(a,b){
    var av=a[col]!==null&&a[col]!==undefined?a[col]:'';
    var bv=b[col]!==null&&b[col]!==undefined?b[col]:'';
    if(!isNaN(Number(av))&&!isNaN(Number(bv)))
      return sortDir==='asc'?Number(av)-Number(bv):Number(bv)-Number(av);
    if(col.includes('date')||col.includes('Date'))
      return sortDir==='asc'?new Date(av)-new Date(bv):new Date(bv)-new Date(av);
    av=String(av).toLowerCase(); bv=String(bv).toLowerCase();
    return sortDir==='asc'?av.localeCompare(bv):bv.localeCompare(av);
  });
  renderTable(SECTIONS[curSection],data);
}

// ── MODAL ─────────────────────────────────────────────
async function openModal(mode,id) {
  id=id||null; modalMode=mode; editId=id;
  var cfg=SECTIONS[curSection];
  var ttl=document.getElementById('modal-title');
  if(ttl) ttl.textContent=(mode==='add'?'Add New ':'Edit ')+cfg.label.replace(/S$/,'');

  var body=document.getElementById('modal-body');
  if(!body) return;
  body.innerHTML='';

  var ex={};
  if(mode==='edit'&&id){
    var r=await authFetch(cfg.api+'/'+id);
    if(r) ex=await r.json();
  }
  buildForm(cfg,body,ex);
  document.getElementById('modal-overlay').classList.add('open');
}

function buildForm(cfg,body,ex) {
  cfg.fields.forEach(function(f){
    var grp=document.createElement('div');
    grp.className='form-group';
    var lbl=document.createElement('label');
    lbl.className='form-lbl';
    lbl.textContent=f.label+(f.required?' *':'');
    grp.appendChild(lbl);

    if(f.type==='select'&&f.source){
      var s=document.createElement('select');
      s.className='form-sel'; s.name=f.name; s.id='field-'+f.name;
      s.innerHTML='<option value="">— Select '+f.label+' —</option>';
      grp.appendChild(s); body.appendChild(grp);
      authFetch(f.source).then(function(r){if(!r)return;r.json().then(function(opts){
        opts.forEach(function(o){
          var op=document.createElement('option');
          op.value=o[f.valKey]; op.textContent=o[f.labelKey];
          if(ex[f.name]==o[f.valKey]) op.selected=true;
          s.appendChild(op);
        });
      });});
    } else if(f.type==='select'&&f.options){
      var s2=document.createElement('select');
      s2.className='form-sel'; s2.name=f.name; s2.id='field-'+f.name;
      s2.innerHTML=f.options.map(function(o){
        return '<option value="'+o+'"'+(ex[f.name]===o?' selected':'')+'>'+o+'</option>';
      }).join('');
      grp.appendChild(s2); body.appendChild(grp);
    } else {
      var inp=document.createElement('input');
      inp.className='form-inp'; inp.type=f.type||'text';
      inp.name=f.name; inp.id='field-'+f.name;
      inp.placeholder='Enter '+f.label.toLowerCase();
      if(f.step) inp.step=f.step;
      if(f.required) inp.required=true;
      var val=ex[f.name]!==undefined?ex[f.name]:'';
      if(f.type==='date'&&val) val=String(val).split('T')[0];
      inp.value=val||'';
      grp.appendChild(inp); body.appendChild(grp);
    }
  });
}

function closeModal(e) {
  if(e&&e.target!==document.getElementById('modal-overlay')) return;
  document.getElementById('modal-overlay').classList.remove('open');
  editId=null;
}

async function saveRecord() {
  var cfg=SECTIONS[curSection]; var body={}; var ok=true;
  cfg.fields.forEach(function(f){
    var el=document.getElementById('field-'+f.name); if(!el) return;
    var v=el.value.trim();
    if(f.required&&!v){ showToast('"'+f.label+'" is required','error'); el.focus(); ok=false; return; }
    body[f.name]=v||null;
  });
  if(!ok) return;
  var isEdit=modalMode==='edit'&&editId;
  var r=await authFetch(isEdit?cfg.api+'/'+editId:cfg.api,{method:isEdit?'PUT':'POST',body:JSON.stringify(body)});
  if(!r) return;
  var d=await r.json();
  if(!r.ok){showToast(d.error||'Request failed','error');return;}
  showToast(isEdit?'Record updated successfully ✓':'Record created successfully ✓');
  document.getElementById('modal-overlay').classList.remove('open');
  loadTable(curSection);
  if(curSection==='products') loadLowStock();
}

async function deleteRecord(id) {
  if(!confirm('Are you sure you want to delete this record?\nThis action cannot be undone.')) return;
  var cfg=SECTIONS[curSection];
  var r=await authFetch(cfg.api+'/'+id,{method:'DELETE'});
  if(!r) return;
  if(r.ok){
    showToast('Record deleted successfully');
    loadTable(curSection);
    if(curSection==='products') loadLowStock();
  } else {
    var d=await r.json(); showToast(d.error||'Delete failed','error');
  }
}

// ── HELPERS ───────────────────────────────────────────
function fmtDate(v) {
  if(!v) return '—';
  try{ return new Date(v).toLocaleDateString('en-GB'); } catch(e){ return v; }
}

function sBadge(s) {
  var m={Completed:'b-green',Processing:'b-amber',Pending:'b-blue',Cancelled:'b-red'};
  return '<span class="badge '+(m[s]||'b-blue')+'">'+(s||'—')+'</span>';
}

function shBadge(s) {
  var m={Delivered:'b-green','In Transit':'b-cyan',Pending:'b-blue',Returned:'b-red'};
  return '<span class="badge '+(m[s]||'b-blue')+'">'+(s||'—')+'</span>';
}

function showToast(msg,type) {
  var t=document.getElementById('toast');
  if(!t) return;
  t.textContent=msg;
  t.className='toast-notify '+(type==='error'?'error':'')+' show';
  setTimeout(function(){ t.classList.remove('show'); },3500);
}