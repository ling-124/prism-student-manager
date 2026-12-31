"use strict";

// Each browser owns its own copy. No credentials or database endpoints are used.
const demo = (() => {
  const key = "prism-student-manager.v1";
  let memory = null;
  let persistent = true;
  try {
    localStorage.setItem(key + ".probe", "1");
    localStorage.removeItem(key + ".probe");
  } catch {
    persistent = false;
  }

  const records = (columns, rows) => rows.map((row) =>
    Object.fromEntries(columns.split(" ").map((name, i) => [name, row[i]]))
  );

  function seed() {
    const data = {
      Department: records("department_id department_name office_location dormitory_area", [
        ["D01", "通信工程", "求知楼 301", "松园"],
        ["D02", "电子工程", "知行楼 205", "竹园"],
        ["D03", "计算机科学与技术", "明理楼 408", "梅园"],
      ]),
      Major: records("major_id major_name department_id", [
        ["M01", "通信工程专业", "D01"],
        ["M02", "信息工程专业", "D01"],
        ["M03", "电子信息工程专业", "D02"],
        ["M04", "软件工程专业", "D03"],
        ["M05", "计算机科学与技术专业", "D03"],
      ]),
      Class: records("class_id enrollment_year major_id", [
        ["240501", 2024, "M05"], ["250101", 2025, "M01"],
        ["260101", 2026, "M01"], ["260201", 2026, "M02"],
        ["260301", 2026, "M03"], ["260401", 2026, "M04"],
        ["260501", 2026, "M05"],
      ]),
      Student: records("student_id student_name age class_id", [
        ["S001", "林知夏", 19, "250101"], ["S002", "沈星河", 20, "250101"],
        ["S003", "宋澄", 18, "260101"], ["S004", "许云帆", 18, "260201"],
        ["S005", "程雨桐", 19, "260301"], ["S006", "叶青禾", 18, "260401"],
        ["S007", "周南星", 21, "240501"], ["S008", "陈亦安", 20, "240501"],
        ["S009", "顾明月", 20, "240501"],
      ]),
      Society: records("society_id society_name founded_year location", [
        ["A01", "计算机学会", 2020, "创客中心 101"],
        ["A02", "摄影学会", 2021, "艺术中心 202"],
        ["A03", "书法学会", 2022, "艺术中心 303"],
      ]),
      Membership: records("student_id society_id join_year", [
        ["S001", "A01", 2025], ["S001", "A02", 2026], ["S002", "A01", 2025],
        ["S003", "A02", 2026], ["S007", "A01", 2024], ["S008", "A02", 2024],
        ["S009", "A01", 2024],
      ]),
    };
    recount(data);
    return data;
  }

  function recount(data) {
    const classes = new Map(data.Class.map(c => [c.class_id, c]));
    const majors = new Map(data.Major.map(m => [m.major_id, m.department_id]));
    const counts = new Map();
    for (const c of data.Class) c.student_count = 0;
    for (const student of data.Student) {
      const c = classes.get(student.class_id);
      c.student_count++;
      const dept = majors.get(c.major_id);
      counts.set(dept, (counts.get(dept) || 0) + 1);
    }
    const changes = [];
    for (const d of data.Department) {
      const actual_count = counts.get(d.department_id) || 0;
      if (d.student_count !== actual_count) {
        changes.push({ ...d, old_count: d.student_count, actual_count });
        d.student_count = actual_count;
      }
    }
    return changes;
  }

  function read() {
    const text = persistent ? localStorage.getItem(key) : memory;
    return text ? JSON.parse(text) : seed();
  }

  function save(data) {
    const text = JSON.stringify(data);
    if (!persistent) memory = text;
    else {
      try { localStorage.setItem(key, text); }
      catch { throw Error("浏览器存储空间不足，未保存此次修改。"); }
    }
  }

  function normalize(k, input) {
    if (k === "age" || k.endsWith("_year")) {
      const [min, max] = k === "age" ? [0, 120] : [1900, 2100];
      if (!Number.isInteger(input) || input < min || input > max)
        throw Error("请输入 " + min + " 至 " + max + " 之间的整数");
      return input;
    }
    const val = String(input ?? "").trim();
    if (!val) throw Error("请填写所有必填项");
    if (k.endsWith("_id") && !/^[a-zA-Z0-9_-]+$/.test(val))
      throw Error("编号仅支持字母、数字、下划线和短横线");
    return val;
  }

  function change(data, action, {table, original, data: values}) {
    const columns = fields[table].split(" ");
    const pk = columns.slice(0, table === "Membership" ? 2 : 1);
    const rows = data[table];
    const index = rows.findIndex(r => pk.every(k => r[k] === original[k]));
    if (action !== "add" && (index < 0 || columns.some(k => original[k] !== rows[index][k])))
      throw Error("记录已变更，请刷新后重试");
    if (action === "delete") {
      if (table === "Student") {
        data.Membership = data.Membership.filter(m => m.student_id !== original.student_id);
      } else if (table !== "Membership") {
        const k = pk[0];
        for (const name of Object.keys(fields)) {
          if (name !== table && data[name].some(r => r[k] === original[k]))
            throw Error("仍有记录引用此项，请先处理关联记录");
        }
      }
      rows.splice(index, 1);
      return;
    }
    const row = {};
    for (const k of columns) {
      row[k] = action === "edit" && pk.includes(k) ? original[k] : normalize(k, values[k]);
      if (refs[k] && refs[k] !== table && !data[refs[k]].some(r => r[k] === row[k]))
        throw Error("关联记录已变更，请刷新后重试");
    }
    if (action === "add" && rows.some(r => pk.every(k => r[k].toUpperCase() === row[k].toUpperCase())))
      throw Error(table === "Membership" ? "该学生已加入这个学会" : "此编号已存在");
    if (table === "Class" && rows.some((r,i) => (action === "add" || i !== index)
        && r.major_id === row.major_id && r.enrollment_year === row.enrollment_year))
      throw Error("该专业在此入学年份已有班级");
    if (table === "Membership") {
      const society = data.Society.find(s => s.society_id === row.society_id);
      if (row.join_year < society.founded_year)
        throw Error("入会年份不能早于学会成立年份，请刷新后确认。");
    }
    if (table === "Society" && data.Membership.some(
        m => m.society_id === row.society_id && m.join_year < row.founded_year))
      throw Error("成立年份不能晚于现有成员最早的入会年份，请刷新后确认。");
    if (action === "add") rows.push(row);
    else rows[index] = row;
  }

  async function api(action, body) {
    const data = read();
    if (action === "data") {
      data.Statistics = data.Society.map(({society_id, society_name}) => ({
        society_id, society_name,
        student_count: data.Membership.filter(m => m.society_id === society_id).length
      }));
      return data;
    }
    const result = [];
    if (action === "rename") {
      const id = normalize("class_id", body.new_class_id);
      const c = data.Class.find(c => c.class_id === body.old_class_id);
      if (!c) throw Error("旧班号不存在，请刷新");
      if (data.Class.some(c => c.class_id.toUpperCase() === id.toUpperCase()))
        throw Error("新班号已存在，请换一个编号");
      for (const s of data.Student) if (s.class_id === c.class_id) s.class_id = id;
      c.class_id = id;
      result.push(c);
    } else if (action !== "check") {
      change(data, action, body);
    }
    const corrections = recount(data);
    save(data);
    return { result: action === "check" ? corrections : result };
  }

  function reset() {
    if (persistent) localStorage.removeItem(key);
    memory = null;
  }
  return { api, reset, persistent, key };
})();
