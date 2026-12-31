"use strict";
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (x) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        x
      ],
  );
const icon = (name) =>
  `<svg class="icon" aria-hidden="true"><use href="icons.svg#${name}"></use></svg>`;
const pages = {
  Student: [
    "学生档案",
    "STUDENT RECORDS",
    "users",
    "学生",
    "student_id student_name age class_id major_name department_name",
    "department_id class_id",
  ],
  Class: [
    "班级管理",
    "CLASS REGISTRY",
    "layers",
    "班级",
    "class_id enrollment_year major_name department_name student_count",
    "department_id major_id",
  ],
  Major: [
    "专业管理",
    "MAJOR REGISTRY",
    "book-open",
    "专业",
    "major_id major_name department_name department_id",
    "department_id",
  ],
  Department: [
    "系别管理",
    "DEPARTMENTS",
    "landmark",
    "系",
    "department_id department_name office_location dormitory_area student_count",
    "",
  ],
  Society: [
    "学会管理",
    "SOCIETIES",
    "orbit",
    "学会",
    "society_id society_name founded_year location",
    "",
  ],
  Membership: [
    "参与记录",
    "MEMBERSHIPS",
    "notebook-tabs",
    "参与记录",
    "student_id student_name society_id society_name join_year",
    "society_id",
  ],
  Statistics: [
    "学会人数",
    "SOCIETY STATISTICS",
    "chart-no-axes-column",
    "学会",
    "society_id society_name student_count members",
    "",
  ],
  Check: [
    "系人数核对",
    "COUNT VERIFICATION",
    "shield-check",
    "系",
    "department_id department_name student_count actual_count status",
    "",
  ],
};
const labels = {
  student_id: "学号",
  student_name: "姓名",
  age: "年龄",
  class_id: "班号",
  major_id: "专业编号",
  major_name: "专业名称",
  department_id: "系编号",
  department_name: "所属系",
  office_location: "办公地点",
  dormitory_area: "宿舍区",
  enrollment_year: "入学年份",
  student_count: "学生人数",
  society_id: "学会编号",
  society_name: "学会名称",
  founded_year: "成立年份",
  location: "活动地点",
  join_year: "入会年份",
  members: "成员名单",
  actual_count: "实际人数",
  status: "核对结果",
};
const fields = {
  Student: "student_id student_name age class_id",
  Class: "class_id enrollment_year major_id",
  Major: "major_id major_name department_id",
  Department: "department_id department_name office_location dormitory_area",
  Society: "society_id society_name founded_year location",
  Membership: "student_id society_id join_year",
};
const refs = {
  class_id: "Class",
  major_id: "Major",
  department_id: "Department",
  society_id: "Society",
  student_id: "Student",
};
const caption = (k) =>
  k === "department_name" && ["Check", "Department"].includes(page)
    ? "系名称"
    : k === "student_count" && page === "Check"
      ? "记录人数"
      : labels[k];
const dialog = $("#dialog");
let db,
  page,
  query = "",
  filters = {},
  sortKey,
  direction,
  current,
  visible = [],
  busy = false,
  loading = false,
  toastId;
const size = 10;
function message(text) {
  clearTimeout(toastId);
  $("#toast").textContent = text;
  $("#toast").hidden = false;
  toastId = setTimeout(() => ($("#toast").hidden = true), 4100);
}
$("#menu").innerHTML = icon("menu");
$("#menu").onclick = () => document.body.classList.toggle("open");
$("#shade").onclick = () => document.body.classList.remove("open");
$("#refresh").innerHTML = icon("refresh-cw");
$("#refresh").onclick = load;
const api = demo.api;
$("#reset").onclick = () => {
  show("重置演示数据", "<p>将恢复最初的 9 名虚构学生和相关记录，同时清除本浏览器内对样例的修改。主题设置会保留。</p>", "确认重置", true);
  dialog.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    demo.reset();
    dialog.close();
    route();
    await load();
    if (db) message("已恢复演示数据");
  };
};
window.addEventListener("storage", (event) => {
  if (event.key === demo.key || event.key === null) {
    if (dialog.open) message("另一页面已修改数据，请刷新后操作");
    else load();
  }
});
async function load() {
  if (loading) return;
  loading = true;
  $("#refresh").disabled = true;
  $("#status").textContent = "同步中";
  $("#status").className = "";
  try {
    db = await api("data");
    $("#status").textContent = demo.persistent ? "演示版 · 仅本机保存" : "演示版 · 刷新后重置";
    $("#status").className = "online";
    $("#alert").hidden = true;
    render();
  } catch (e) {
    console.warn(e.message);
    $("#status").textContent = "读取失败";
    $("#status").className = "offline";
    $("#alert").hidden = false;
    $("#alert").textContent =
      "无法读取演示数据。可点击顶部重置按钮恢复初始样例。";
    db = null;
    $("#panel").replaceChildren();
    $(".metrics").replaceChildren();
  } finally {
    loading = false;
    $("#refresh").disabled = false;
  }
}
// 关联字段用于展示与检索，提交时只取对应基础表的字段。
function rows() {
  const index = (key, id) => new Map(db[key].map((r) => [r[id], r]));
  const majors = index("Major", "major_id"),
    depts = index("Department", "department_id"),
    classes = index("Class", "class_id");
  const students = index("Student", "student_id"),
    societies = index("Society", "society_id");
  const classData = (c) => {
    const major = majors.get(c?.major_id);
    return {
      major_id: c?.major_id,
      major_name: major?.major_name,
      department_id: major?.department_id,
      department_name: depts.get(major?.department_id)?.department_name,
    };
  };
  if (page === "Student")
    return db.Student.map((r) => ({
      ...r,
      ...classData(classes.get(r.class_id)),
    }));
  if (page === "Class") return db.Class.map((r) => ({ ...r, ...classData(r) }));
  if (page === "Major")
    return db.Major.map((r) => ({
      ...r,
      department_name: depts.get(r.department_id)?.department_name,
    }));
  if (page === "Membership")
    return db.Membership.map((r) => ({
      ...r,
      student_name: students.get(r.student_id)?.student_name,
      society_name: societies.get(r.society_id)?.society_name,
    }));
  if (page === "Statistics")
    return db.Statistics.map((r) => ({
      ...r,
      members:
        db.Membership.filter((m) => m.society_id === r.society_id)
          .map((m) => students.get(m.student_id)?.student_name)
          .join("、") || "暂无成员",
    }));
  if (page === "Check")
    return db.Department.map((r) => {
      const actual_count = db.Student.filter(
        (s) =>
          classData(classes.get(s.class_id)).department_id === r.department_id,
      ).length;
      return {
        ...r,
        actual_count,
        status: actual_count === r.student_count ? "一致" : "待修正",
      };
    });
  return db[page];
}
function route() {
  const hash = location.hash.slice(1);
  page = Object.hasOwn(pages, hash) ? hash : "Student";
  query = "";
  filters = {};
  current = 1;
  direction = 1;
  sortKey = pages[page][4].split(" ")[0];
  document.body.classList.remove("open");
  if (dialog.open && !busy) dialog.close();
  document.title = pages[page][0] + " · 棱塔学生管理系统";
  let html = "";
  for (const [key, [title, en, i]] of Object.entries(pages)) {
    if (key === "Student") html += "<h3>基础档案 <small>RECORDS</small></h3>";
    if (key === "Society") html += "<h3>学会事务 <small>SOCIETIES</small></h3>";
    if (key === "Statistics") html += "<h3>统计维护 <small>TOOLS</small></h3>";
    html += `<a href="#${key}" ${page === key ? 'aria-current="page"' : ""}>${icon(i)}${title}</a>`;
  }
  $("#nav").innerHTML = html;
  $("#crumb").innerHTML =
    "管理终端 " + icon("chevron-right") + "<b>" + pages[page][0] + "</b>";
  $("#heroText").innerHTML =
    '<div class="eyebrow">' +
    pages[page][1] +
    "</div><h1>" +
    pages[page][0].slice(0, -2) +
    "<span>" +
    pages[page][0].slice(-2) +
    '</span></h1><div class="bar"></div><div class="metrics"></div>';
  if (db) render();
}
window.onhashchange = route;
$("#nav").onclick = () => document.body.classList.remove("open");
function options(k, value, form = false) {
  const names = {
    department_id: "department_name",
    student_id: "student_name",
    society_id: "society_name",
    major_id: "major_name",
  };
  const list = db[refs[k]];
  return list
    .map((r) => {
      let name = r[names[k]];
      if (k === "class_id" && form)
        name = db.Major.find((m) => m.major_id === r.major_id)?.major_name;
      return `<option value="${esc(r[k])}" ${r[k] === value ? "selected" : ""}>${esc(form && name ? r[k] + " · " + name : name || r[k])}</option>`;
    })
    .join("");
}
function render() {
  const counters = ["Student", "Class", "Major", "Department"];
  $(".metrics").innerHTML = counters
    .map(
      (key) =>
        `<a href="#${key}">${key === "Department" ? "系别" : pages[key][3]}<b>${db[key].length}</b></a>`,
    )
    .join("");
  const [title, en, i, n, cols, filter] = pages[page];
  const pick = filter
    ? filter
        .split(" ")
        .map((k) => {
          if (!db[refs[k]].some((r) => r[k] === filters[k])) delete filters[k];
          return `<select class="filter" aria-label="${labels[k]}" data-filter="${k}"><option value="">全部${pages[refs[k]][3]}</option>${options(k, filters[k])}</select>`;
        })
        .join("")
    : "";
  const actions = fields[page]
    ? `<button class="primary" id="add">${icon("plus")}新增${n}</button>`
    : page === "Check"
      ? `<button class="primary" id="check">${icon("shield-check")}核对并修正</button>`
      : "";
  const note =
    page === "Check"
      ? "核对记录人数与学生档案的实际人数，仅修正不一致的系。"
      : page === "Statistics"
        ? "按学会统计参加人数，未招收成员的学会也会显示。"
        : "";
  $("#panel").innerHTML = `<div class="toolbar">
    <label class="search">${icon("search")}<input type="search" id="q" value="${esc(query)}" placeholder="${page === "Student" ? "搜索学号、姓名、班号…" : "搜索" + n + "…"}" aria-label="搜索"></label>
    ${pick}<div class="right"><button id="export" title="导出筛选结果为 CSV">${icon("download")}导出</button>${actions}</div>
  </div>${note ? '<p class="note">' + icon("info") + note + "</p>" : ""}<div id="grid"></div>`;
  $("#q").oninput = (e) => {
    query = e.target.value;
    current = 1;
    grid();
  };
  document.querySelectorAll(".filter").forEach(
    (el) =>
      (el.onchange = () => {
        filters[el.dataset.filter] = el.value;
        current = 1;
        grid();
      }),
  );
  if ($("#add")) $("#add").onclick = () => editor("add");
  if ($("#check")) $("#check").onclick = () => editor("check");
  $("#export").onclick = download;
  grid();
}
const collate = new Intl.Collator("zh-CN", { numeric: true });
function grid() {
  const columns = pages[page][4].split(" "),
    canEdit = !!fields[page];
  visible = rows()
    .filter(
      (r) =>
        Object.entries(filters).every(([k, v]) => !v || r[k] === v) &&
        Object.values(r)
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => direction * collate.compare(a[sortKey], b[sortKey]));
  const total = Math.max(1, Math.ceil(visible.length / size));
  current = Math.min(current, total);
  const offset = (current - 1) * size;
  const head = columns
    .map(
      (k) =>
        `<th><button data-sort="${k}">${caption(k)}${icon(sortKey === k ? (direction === 1 ? "arrow-up" : "arrow-down") : "arrow-up-down")}</button></th>`,
    )
    .join("");
  const list = visible
    .slice(offset, offset + size)
    .map((r, i) => {
      const tools = canEdit
        ? `<td class="actions">${page === "Class" ? '<button data-action="rename">' + icon("replace") + "改班号</button>" : ""}<button data-action="edit">${icon("pencil")}编辑</button><button class="danger" data-action="delete" title="删除" aria-label="删除${esc(r[columns[0]])}">${icon("trash-2")}</button></td>`
        : "";
      return `<tr data-index="${i + offset}">${columns.map((k, j) => `<td data-label="${caption(k)}" class="${k} ${j === 0 ? "code" : ""}">${k === "status" ? '<b class="' + (r.status === "一致" ? "ok" : "warn") + '">' + r.status + "</b>" : esc(r[k])}</td>`).join("")}${tools}</tr>`;
    })
    .join("");
  $("#grid").innerHTML =
    `<div class="mobile-sort"><select aria-label="排序字段" id="sortMobile">${columns.map((k) => '<option value="' + k + '" ' + (k === sortKey ? "selected" : "") + ">" + caption(k) + "</option>").join("")}</select><button id="reverse">${icon(direction === 1 ? "arrow-up" : "arrow-down")}${direction === 1 ? "升序" : "降序"}</button></div><div class="scroll"><table><thead><tr>${head}${canEdit ? '<th class="ops">操作</th>' : ""}</tr></thead><tbody>${list}</tbody></table></div>
  ${!list ? '<div class="empty">没有符合条件的记录</div>' : ""}
  <footer>共 <b>${visible.length}</b> 条记录<div><button id="prev" aria-label="上一页" ${current === 1 ? "disabled" : ""}>${icon("chevron-left")}</button><span>${current} / ${total}</span><button id="next" aria-label="下一页" ${current === total ? "disabled" : ""}>${icon("chevron-right")}</button></div></footer>`;
  $("#sortMobile").onchange = (e) => {
    sortKey = e.target.value;
    direction = 1;
    current = 1;
    grid();
  };
  $("#reverse").onclick = () => {
    direction *= -1;
    current = 1;
    grid();
  };
  $("#prev").onclick = () => {
    current--;
    grid();
  };
  $("#next").onclick = () => {
    current++;
    grid();
  };
  $("#export").disabled = !visible.length;
  $("#grid").onclick = (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const key = btn.dataset.sort;
    if (key) {
      direction = sortKey === key ? -direction : 1;
      sortKey = key;
      grid();
    }
    if (btn.dataset.action)
      editor(btn.dataset.action, visible[btn.closest("tr").dataset.index]);
  };
}
function download() {
  const cols = pages[page][4].split(" ");
  const cell = (v) =>
    '"' +
    String(v)
      .replace(/^[=+@\-\t\r]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const content = [
    cols.map(caption),
    ...visible.map((r) => cols.map((k) => r[k])),
  ]
    .map((line) => line.map(cell).join(","))
    .join("\r\n");
  const a = document.createElement("a");
  a.download = pages[page][0] + ".csv";
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + content], { type: "text/csv;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function input(k, value, locked, isRef) {
  const title = k === "new_class_id" ? "新班号" : caption(k),
    id = k.endsWith("_id");
  const max =
    { student_id: 20, office_location: 100, location: 100 }[k] ||
    (id ? 10 : 50);
  let type = 'type="text" maxlength="' + max + '"';
  if (id)
    type +=
      ' pattern="[A-Za-z0-9_\\-]+" title="可用字母、数字、下划线或短横线"';
  if (k === "age" || k.endsWith("_year"))
    type =
      'type="number" ' +
      (k === "age" ? 'min="0" max="120"' : 'min="1900" max="2100"');
  const control = isRef
    ? `<select name="${k}" required><option value="">请选择${title}</option>${options(k, value, true)}</select>`
    : `<input name="${k}" ${type} value="${esc(value)}" ${locked ? "readonly" : "required"} placeholder="请输入${title}">`;
  return "<label>" + title + control + "</label>";
}
function show(title, html, button, destructive = false) {
  dialog.innerHTML = `<form><div class="modalHead"><h2>${title}</h2><button type="button" class="close" aria-label="关闭">${icon("x")}</button></div>
  <div class="formBody">${html}<div id="error" role="alert" hidden></div></div>
  <div class="modalFoot"><button type="button" class="close">${button ? "取消" : "完成"}</button>
  ${button ? '<button class="' + (destructive ? "remove" : "primary") + '" type="submit">' + button + "</button>" : ""}</div></form>`;
  dialog
    .querySelectorAll(".close")
    .forEach((b) => (b.onclick = () => dialog.close()));
  if (!dialog.open) dialog.showModal();
  dialog.querySelector("input:not([readonly]), select")?.focus();
}
dialog.oncancel = (e) => {
  if (busy) e.preventDefault();
};
// 表单按当前快照给出界限。演示版保存时还会重新读取浏览器中的记录。
function installYearBounds(form, table) {
  const hint = form.querySelector("#yearHint");
  if (!hint) return;
  const membership = table === "Membership";
  const year = form.elements.namedItem(membership ? "join_year" : "founded_year");
  const society = form.elements.namedItem("society_id");
  const error = form.querySelector("#error");
  year.setAttribute("aria-describedby", "yearHint error");

  function validate() {
    const bound = membership
      ? db.Society.find((s) => s.society_id === society.value)?.founded_year
      : db.Membership.reduce(
          (first, m) =>
            m.society_id === society.value && (first == null || m.join_year < first)
              ? m.join_year
              : first,
          null,
        );
    year.min = membership && bound != null ? bound : 1900;
    year.max = !membership && bound != null ? bound : 2100;
    hint.textContent = membership
      ? bound == null
        ? "选择学会后可查看最早入会年份。"
        : `该学会成立于 ${bound} 年，成立当年即可入会。`
      : bound == null
        ? "该学会暂无成员，成立年份可填 1900 至 2100 年。"
        : `现有成员最早于 ${bound} 年入会。`;
    let message = "";
    if (bound != null && membership && year.valueAsNumber < bound)
      message = `入会年份不能早于学会成立年份（${bound} 年）。`;
    if (bound != null && !membership && year.valueAsNumber > bound)
      message = `成立年份不能晚于最早入会年份（${bound} 年）。`;
    year.setCustomValidity(message);
    year.setAttribute("aria-invalid", message ? "true" : "false");
    error.textContent = message;
    error.hidden = !message;
  }
  year.addEventListener("input", validate);
  if (membership) society.addEventListener("change", validate);
  validate();
}
function editor(action, row = {}) {
  const table = page,
    n = pages[table][3],
    keys = fields[table]?.split(" ") || [];
  const title = {
    add: "新增" + n,
    edit: "编辑" + n,
    delete: "删除" + n,
    check: "核对并修正系人数",
    rename: "修改班号",
  }[action];
  let html = "";
  if (action === "delete") {
    const record =
      table === "Membership"
        ? row.student_name + " · " + row.society_name
        : [row[keys[0]], row[keys[1].endsWith("_name") ? keys[1] : ""]]
            .filter(Boolean)
            .join(" · ");
    html = "<p>确认删除「" + esc(record) + "」？此操作无法在页面中撤销。</p>";
    if (table === "Student")
      html +=
        '<p class="warn">将同时删除该学生的 ' +
        db.Membership.filter((m) => m.student_id === row.student_id).length +
        " 条学会参与记录。</p>";
  } else if (action === "check") {
    html =
      "<p>将逐系检查 " +
      db.Department.length +
      " 个系的人数，并把不一致的记录更新为实际人数。</p>";
  } else if (action === "rename") {
    html =
      "<p>原班号 <strong>" +
      esc(row.class_id) +
      "</strong>，班内 " +
      row.student_count +
      " 名学生的班号将同步更新。</p>" +
      input("new_class_id", "", false, false);
  } else {
    html = keys
      .map((k, j) => {
        const primary = table === "Membership" ? j < 2 : j === 0;
        const locked = primary && action === "edit";
        return input(
          k,
          row[k],
          locked,
          !locked && refs[k] && refs[k] !== table,
        );
      })
      .join("");
    html += "<small>仅供演示，请勿填写真实个人信息。</small>";
    if (table === "Membership" || (table === "Society" && action === "edit"))
      html += '<small id="yearHint" aria-live="polite"></small>';
    if (table === "Student")
      html += "<small>保存后，班级和系的人数会自动更新。</small>";
    if (table === "Class" && action === "edit")
      html += "<small>如需变更编号，请使用列表中的「改班号」。</small>";
  }
  show(
    title,
    html,
    action === "delete" ? "确认删除" : action === "check" ? "开始核对" : "保存",
    action === "delete",
  );
  installYearBounds(dialog.querySelector("form"), table);
  dialog.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    if (busy || loading) return;
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    form
      .querySelectorAll("input[type=number]")
      .forEach((el) => (data[el.name] = el.valueAsNumber));
    busy = true;
    form.querySelectorAll("button").forEach((b) => (b.disabled = true));
    try {
      const payload =
        action === "rename"
          ? { old_class_id: row.class_id, new_class_id: data.new_class_id }
          : { table, data, original: row };
      const { result } = await api(action, payload);
      dialog.close();
      if (action === "check") {
        const details = result.length
          ? "<table><thead><tr><th>系编号</th><th>系名称</th><th>原人数</th><th>实际人数</th></tr></thead><tbody>" +
            result
              .map(
                (r) =>
                  "<tr>" +
                  [
                    r.department_id,
                    r.department_name,
                    r.old_count,
                    r.actual_count,
                  ]
                    .map((v) => "<td>" + esc(v) + "</td>")
                    .join("") +
                  "</tr>",
              )
              .join("") +
            "</tbody></table>"
          : "<p>各系的记录人数与实际人数一致，无需修正。</p>";
        show("核对完成 · 修正 " + result.length + " 个系", details);
      } else if (action === "rename") {
        show(
          "班号已更新",
          "<p>" +
            esc(row.class_id) +
            " → <strong>" +
            esc(result[0].class_id) +
            "</strong></p><p>该班实际人数为 " +
            result[0].student_count +
            " 人，学生档案已同步。</p>",
        );
      } else {
        if (action === "add") {
          query = "";
          filters = {};
          current = 1;
        }
        message(
          n +
            (action === "delete"
              ? "已删除"
              : action === "edit"
                ? "已更新"
                : "已新增"),
        );
      }
      await load();
    } catch (e) {
      $("#error").textContent = e.message;
      $("#error").hidden = false;
    } finally {
      busy = false;
      form.querySelectorAll("button").forEach((b) => (b.disabled = false));
    }
  };
}
route();
load();
