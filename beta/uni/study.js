// Keep the pressed row in view when a longer section above it collapses.
function studyRefresh(button) {
  const top = button.getBoundingClientRect().top;
  const focused = document.activeElement === button;
  render();
  const next = document.getElementById(button.id);
  if (!next) return;
  const shift = next.getBoundingClientRect().top - top;
  if (shift) window.scrollBy(0, shift);
  if (focused) next.focus({preventScroll:true});
}

function studyFold({id, title, subtitle, number, count, leading, open, disabled, toggle, fill}) {
  const box = el("section", "bu-fold");
  const row = el("div", "bu-fold-row");
  const button = homeButton("bu-fold-btn", null, () => {
    toggle(!open);
    studyRefresh(button);
  });
  button.id = "bu-" + id;
  button.disabled = !!disabled;
  button.setAttribute("aria-expanded", String(open));
  if (leading) row.append(leading);
  if (number != null) button.append(el("span", "bu-no", String(number).padStart(2, "0")));
  const text = el("span", "bu-fold-title");
  text.append(el("strong", null, title));
  if (subtitle) text.append(el("small", null, subtitle));
  button.append(text);
  if (count) button.append(el("span", "bu-count", count));
  if (!disabled) button.append(homeIcon("next"));
  row.append(button);
  box.append(row);
  if (open) {
    box.classList.add("bu-expanded");
    const body = el("div", "bu-fold-body");
    fill(body);
    box.append(body);
  }
  return box;
}

function studyList(app) {
  const list = el("div", "bu-study-list");
  app.append(list);
  return list;
}

// Both saved idea prompts and standalone mock questions use the Part folders.
function savedParts(app, groups, stateKey, fill) {
  const list = studyList(app);
  for (const {part, count, items} of groups) {
    const box = studyFold({
      id:stateKey + part, title:"Part " + part, count:count + "개",
      open:count > 0 && view[stateKey] === part, disabled:!count,
      toggle(on) {
        view[stateKey] = on ? part : null;
        view.savedTopic = undefined;
      },
      fill:body => fill(body, part, items)
    });
    box.classList.add("bu-folder");
    list.append(box);
  }
}
