// Resolve the palette before first paint. Only an explicit theme link changes a saved choice.
(() => {
  const themes = {
    light: "棱塔 · 浅色",
    dark: "棱塔 · 深色",
    rhodes: "明日方舟 · 罗德岛",
    endfield: "明日方舟 · 终末地",
  };
  const rosters = {
    rhodes: [
      ["kaltsit", "凯尔希", "KAL'TSIT"],
      ["amiya", "阿米娅", "AMIYA"],
      ["chen", "陈", "CH'EN"],
      ["texas", "德克萨斯", "TEXAS"],
      ["exusiai", "能天使", "EXUSIAI"],
      ["ptilopsis", "白面鸮", "PTILOPSIS"],
    ],
    endfield: [
      ["perlica", "佩丽卡", "PERLICA"],
      ["endministrator2", "管理员", "ENDMINISTRATOR"],
      ["chen", "陈千语", "CHEN QIANYU"],
      ["lifeng", "黎风", "LIFENG"],
      ["laevatain", "莱万汀", "LAEVATAIN"],
      ["yvonne", "伊冯", "YVONNE"],
    ],
  };
  const el = (s) => document.querySelector(s);
  const root = document.documentElement;
  const key = "prism-theme";
  const url = new URL(location.href);
  const requested = url.searchParams.get("theme");
  function read(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  }
  function save(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* Keep in-tab controls usable. */
    }
  }
  function apply(name) {
    root.dataset.theme = name;
    root.toggleAttribute("data-terminal", !!rosters[name]);
    el('link[rel="icon"]').href =
      name === "rhodes"
        ? "themes/rhodes/favicon.svg"
        : name === "endfield"
          ? "themes/endfield/mark.svg"
          : "mark.svg";
  }
  const saved = read(key);
  if (Object.hasOwn(themes, requested)) {
    apply(requested);
    save(key, requested);
    url.searchParams.delete("theme");
    history.replaceState(history.state, "", url);
  } else {
    apply(Object.hasOwn(themes, saved) ? saved : "light");
  }

  document.addEventListener("DOMContentLoaded", () => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let timer, index, paused, name, people, portraits;
    const choices = el("#operators");
    const pause = el("#play");
    const themeList = el("#themeList");
    const two = (n) => String(n).padStart(2, "0");
    function close(menu) {
      menu.open = false;
      menu.querySelector("summary").focus({ preventScroll: true });
    }
    for (const picker of [el("#themes"), el("#roster")]) {
      picker.onkeydown = (e) => {
        if (e.key === "Escape" && picker.open) close(picker);
      };
      for (const type of ["pointerdown", "focusin"]) {
        document.addEventListener(type, (event) => {
          if (picker.open && !picker.contains(event.target))
            picker.open = false;
        });
      }
      picker.ontoggle = schedule;
    }

    // The countdown is reset after manual navigation and suspended while hidden.
    function schedule() {
      clearTimeout(timer);
      if (!people) return;
      pause.disabled = reduced.matches;
      pause.textContent = reduced.matches ? "手动" : paused ? "播放" : "暂停";
      pause.title = reduced.matches
        ? "系统已开启减少动态效果"
        : pause.textContent + "轮播";
      if (
        !paused &&
        !reduced.matches &&
        !document.hidden &&
        !el("#roster").open &&
        !el("#themes").open
      )
        timer = setTimeout(() => show(index + 1), 8000);
    }

    function show(i) {
      index = (i + people.length) % people.length;
      const [id, label, code] = people[index];
      el("#portrait").replaceChildren(portraits[index]);
      el("#roster summary img").replaceWith(
        choices.children[index].querySelector("img").cloneNode(),
      );
      el("#caption small").textContent = code;
      el("#caption b").textContent = label;
      el("#switcher span").textContent =
        two(index + 1) + " / " + two(people.length);
      for (const item of choices.children)
        item.setAttribute("aria-pressed", String(item.value === id));
      if (paused) save(key + "-" + name, id);
      schedule();
    }
    function update() {
      name = root.dataset.theme;
      people = rosters[name];
      el("#theme span").textContent = themes[name];
      el("#theme").setAttribute(
        "aria-label",
        "切换主题，当前为" + themes[name],
      );
      for (const item of themeList.children)
        item.setAttribute("aria-pressed", String(item.value === name));
      el("#showcase").hidden = el("#roster").hidden = !people;
      clearTimeout(timer);
      if (!people) {
        portraits = null;
        el("#portrait").replaceChildren();
        choices.replaceChildren();
        return;
      }
      portraits = people.map(([id]) => {
        const image = new Image();
        image.alt = "";
        image.dataset.id = id;
        image.src = `themes/${name}/${id}.png`;
        return image;
      });
      choices.innerHTML = people
        .map(
          ([id, label]) =>
            `<button value="${id}"><img alt="" src="themes/${name}/avatars/${id}.png"/>${label}</button>`,
        )
        .join("");
      const fixed = read(key + "-" + name);
      const at = people.findIndex(([id]) => id === fixed);
      paused = at >= 0;
      show(paused ? at : 0);
    }
    themeList.innerHTML = Object.entries(themes)
      .map(
        ([id, text]) =>
          `<button value="${id}"><i aria-hidden="true"></i>${text}
        <svg class="icon" aria-hidden="true"><use href="icons.svg#check"/></svg>
      </button>`,
      )
      .join("");
    themeList.onclick = (e) => {
      const button = e.target.closest("button");
      if (!button) return;
      apply(button.value);
      save(key, button.value);
      update();
      close(el("#themes"));
    };
    choices.onclick = (e) => {
      const button = e.target.closest("button");
      if (!button) return;
      paused = true;
      show(people.findIndex(([id]) => id === button.value));
      close(el("#roster"));
    };
    el("#back").onclick = () => show(index - 1);
    el("#forward").onclick = () => show(index + 1);
    pause.onclick = () => {
      paused = !paused;
      save(key + "-" + name, paused ? people[index][0] : "");
      schedule();
    };
    document.addEventListener("visibilitychange", schedule);
    reduced.addEventListener("change", schedule);
    update();
  });
})();
