const TIME_POINTS = [
  '8:30 AM',
  '9:00 AM',
  '9:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '12:00 PM',
  '12:30 PM',
  '1:00 PM',
  '1:30 PM',
  '2:00 PM',
  '2:30 PM',
  '3:00 PM',
  '3:30 PM',
  '4:00 PM',
  '4:30 PM',
  '5:00 PM',
  '5:30 PM',
  '6:00 PM',
];

const extTimeFrom = document.getElementById('extTimeFrom');
const extTimeTo = document.getElementById('extTimeTo');
const shorthandInput = document.getElementById('shorthandInput');
const previewCourse = document.getElementById('previewCourse');
const previewTeacher = document.getElementById('previewTeacher');
const previewRoom = document.getElementById('previewRoom');
const statusMsg = document.getElementById('statusMsg');
const fillBtn = document.getElementById('fillBtn');
const fillAndAddBtn = document.getElementById('fillAndAddBtn');
const popoutBtn = document.getElementById('popoutBtn');

function populateFromOptions() {
  extTimeFrom.innerHTML = '';
  TIME_POINTS.slice(0, -1).forEach((t) => {
    const opt = document.createElement('option');
    opt.value = t;
    opt.textContent = t;
    extTimeFrom.appendChild(opt);
  });
  extTimeFrom.value = localStorage.getItem('ri_ext_from') || TIME_POINTS[0];
}

function populateToOptions(preferredTo) {
  const fromIdx = TIME_POINTS.indexOf(extTimeFrom.value);
  const validTo = TIME_POINTS.slice(fromIdx + 1);
  const current = preferredTo || extTimeTo.value;

  extTimeTo.innerHTML = '';
  validTo.forEach((t) => {
    const opt = document.createElement('option');
    opt.value = t;
    opt.textContent = t;
    extTimeTo.appendChild(opt);
  });

  if (validTo.includes(current)) {
    extTimeTo.value = current;
  } else {
    extTimeTo.value = validTo[Math.min(2, validTo.length - 1)] || validTo[0];
  }
}

function parseShorthand(raw) {
  const parts = raw
    .split('/')
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  if (parts.length < 3) {
    return {
      course: parts[0] || '',
      teacher: parts[1] || '',
      room: parts[2] || '',
      valid: false,
    };
  }

  // Support 3 parts: Course / Teacher / Room
  const room = parts[parts.length - 1];
  const teacher = parts[parts.length - 2];
  const course = parts.slice(0, parts.length - 2).join('/');

  return {
    course,
    teacher,
    room,
    valid: Boolean(course && teacher && room),
  };
}

function updatePreview() {
  const parsed = parseShorthand(shorthandInput.value);
  previewCourse.textContent = parsed.course || '—';
  previewTeacher.textContent = parsed.teacher || '—';
  previewRoom.textContent = parsed.room || '—';
  localStorage.setItem('ri_ext_shorthand', shorthandInput.value);
}

function showStatus(text, isError = false) {
  statusMsg.textContent = text;
  statusMsg.className = `status-msg ${isError ? 'err' : 'ok'}`;
}

async function runAutofill(shouldSubmit) {
  const parsed = parseShorthand(shorthandInput.value);
  if (!parsed.valid) {
    showStatus('Enter Course/Teacher/Room (e.g. EE/TMH/410).', true);
    shorthandInput.focus();
    return;
  }

  const payload = {
    timeFrom: extTimeFrom.value,
    timeTo: extTimeTo.value,
    course: parsed.course,
    teacher: parsed.teacher,
    room: parsed.room,
    shouldSubmit,
  };

  try {
    const tabs = await chrome.tabs.query({ active: true, windowType: 'normal' });
    const tab = tabs[0];
    if (!tab || !tab.id) {
      showStatus('No active browser tab found.', true);
      return;
    }

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: applyRoutineToPage,
      args: [payload],
    });

    const res = results && results[0] && results[0].result;
    if (res && res.ok) {
      showStatus(
        shouldSubmit
          ? `Filled & added: ${parsed.course} (${parsed.room})`
          : `Auto-filled: ${parsed.course} / ${parsed.teacher} / ${parsed.room}`
      );
      if (shouldSubmit) {
        shorthandInput.value = '';
        updatePreview();
      }
      shorthandInput.focus();
    } else {
      showStatus(
        (res && res.error) || 'Open the Routine Inputter website tab first.',
        true
      );
    }
  } catch (err) {
    showStatus(`Could not access this page: ${err.message}`, true);
  }
}

// Runs inside the target webpage context
async function applyRoutineToPage(data) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function setReactValue(el, value) {
    const proto =
      el.tagName === 'SELECT'
        ? window.HTMLSelectElement.prototype
        : window.HTMLInputElement.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
    if (descriptor && descriptor.set) {
      descriptor.set.call(el, value);
    } else {
      el.value = value;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // If user is on the Room Availability Home Page, switch to Routine Inputter tab first
  if (!document.getElementById('courseNameInput')) {
    const navButtons = Array.from(document.querySelectorAll('.page-nav-btn'));
    const inputterBtn = navButtons.find((btn) => {
      const txt = btn.textContent.toLowerCase();
      return txt.includes('admin panel') || txt.includes('routine inputter');
    });
    if (inputterBtn) {
      inputterBtn.click();
      await sleep(60);
    }
  }

  const timeFromEl = document.getElementById('timeFromSelect');
  const timeToEl = document.getElementById('timeToSelect');
  const courseEl = document.getElementById('courseNameInput');
  const teacherEl = document.getElementById('teacherNameInput');
  const roomEl = document.getElementById('roomNumberInput');

  if (!timeFromEl || !timeToEl || !courseEl || !teacherEl || !roomEl) {
    return {
      ok: false,
      error: 'Routine Inputter fields not found on this tab.',
    };
  }

  setReactValue(timeFromEl, data.timeFrom);
  await sleep(30);
  setReactValue(timeToEl, data.timeTo);

  setReactValue(courseEl, data.course);
  setReactValue(teacherEl, data.teacher);
  setReactValue(roomEl, data.room);

  if (data.shouldSubmit) {
    await sleep(30);
    const submitBtn = document.querySelector('.ri-btn-primary');
    if (submitBtn) submitBtn.click();
  }

  return { ok: true };
}

// Initialize popup
populateFromOptions();
populateToOptions(localStorage.getItem('ri_ext_to'));
shorthandInput.value = localStorage.getItem('ri_ext_shorthand') || '';
updatePreview();

extTimeFrom.addEventListener('change', () => {
  localStorage.setItem('ri_ext_from', extTimeFrom.value);
  populateToOptions();
  localStorage.setItem('ri_ext_to', extTimeTo.value);
});

extTimeTo.addEventListener('change', () => {
  localStorage.setItem('ri_ext_to', extTimeTo.value);
});

shorthandInput.addEventListener('input', updatePreview);
shorthandInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    runAutofill(false);
  }
});

fillBtn.addEventListener('click', () => runAutofill(false));
fillAndAddBtn.addEventListener('click', () => runAutofill(true));

if (popoutBtn) {
  if (new URLSearchParams(window.location.search).get('window') === '1') {
    popoutBtn.style.display = 'none';
  }
  popoutBtn.addEventListener('click', () => {
    chrome.windows.create({
      url: chrome.runtime.getURL('popup.html?window=1'),
      type: 'popup',
      width: 360,
      height: 460,
    });
  });
}

