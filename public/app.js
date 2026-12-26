const state = {
  token: localStorage.getItem('eduindia_token') || '',
  user: null,
  activeCourse: null,
  completedLessonIds: new Set(),
};

const el = (id) => document.getElementById(id);

function showToast(msg, isError = false) {
  const toast = el('toast');
  toast.textContent = msg;
  toast.className = `toast${isError ? ' error' : ''}`;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.add('hidden'), 4000);
}

function escapeText(value) {
  const div = document.createElement('div');
  div.textContent = String(value ?? '');
  return div.innerHTML;
}

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  if (!(options.body instanceof FormData) && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
    body:
      options.body instanceof FormData || typeof options.body === 'string' || !options.body
        ? options.body
        : JSON.stringify(options.body),
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function renderAuthState() {
  const authBar = el('authBar');
  const authSection = el('authSection');
  const createBtn = el('toggleCreateCourseBtn');

  if (state.user) {
    authSection.classList.add('hidden');
    authBar.innerHTML = `
      <span>${escapeText(state.user.name)} <span class="badge">${escapeText(state.user.role)}</span></span>
      <button id="logoutBtn" class="btn btn-light">Log out</button>
    `;
    el('logoutBtn').addEventListener('click', () => {
      state.token = '';
      state.user = null;
      localStorage.removeItem('eduindia_token');
      el('courseDetail').classList.add('hidden');
      renderAuthState();
      loadCourses();
    });
    if (state.user.role === 'instructor' || state.user.role === 'admin') {
      createBtn.classList.remove('hidden');
    } else {
      createBtn.classList.add('hidden');
    }
  } else {
    authSection.classList.remove('hidden');
    authBar.innerHTML = '';
    createBtn.classList.add('hidden');
    el('createCourseForm').classList.add('hidden');
  }
}

async function restoreSession() {
  if (!state.token) {
    renderAuthState();
    return;
  }
  try {
    const data = await api('/auth/me');
    state.user = data.user;
  } catch {
    state.token = '';
    localStorage.removeItem('eduindia_token');
  }
  renderAuthState();
}

async function loadCourses() {
  try {
    const data = await api('/courses');
    const list = el('courseList');
    if (!data.courses.length) {
      list.innerHTML = '<div class="card muted">No courses yet. Instructors can create one above.</div>';
      return;
    }

    list.innerHTML = data.courses
      .map(
        (c) => `
      <article class="card">
        <h3>${escapeText(c.title)}</h3>
        <p class="muted">${escapeText(c.description || '')}</p>
        <p class="muted">Instructor: ${escapeText(c.instructor_name)} · ${c.lesson_count} lessons</p>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">
          <strong>${c.price_paise > 0 ? `₹${(c.price_paise / 100).toFixed(0)}` : 'Free'}</strong>
          <button class="btn btn-primary" data-open-course="${c.id}">
            ${c.is_enrolled ? 'Continue' : 'View Course'}
          </button>
        </div>
      </article>`
      )
      .join('');

    list.querySelectorAll('[data-open-course]').forEach((btn) => {
      btn.addEventListener('click', () => openCourse(btn.dataset.openCourse));
    });
  } catch (err) {
    showToast(err.message, true);
  }
}

async function openCourse(courseId) {
  try {
    const data = await api(`/courses/${courseId}`);
    state.activeCourse = data.course;
    state.completedLessonIds = new Set();

    el('courseDetail').classList.remove('hidden');
    el('detailTitle').textContent = data.course.title;
    el('detailDescription').textContent = data.course.description || '';

    const actions = el('detailActions');
    actions.innerHTML = '';
    if (!data.course.is_enrolled) {
      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.textContent =
        data.course.price_paise > 0
          ? `Buy & Enroll (₹${(data.course.price_paise / 100).toFixed(0)})`
          : 'Enroll Free';
      btn.addEventListener('click', () => handleEnrollOrPay(data.course));
      actions.appendChild(btn);
    } else {
      actions.innerHTML = '<span class="badge">Enrolled</span>';
    }

    if (data.course.can_manage) {
      const editBtn = document.createElement('button');
      editBtn.className = 'btn btn-ghost';
      editBtn.style.marginLeft = '8px';
      editBtn.textContent = 'Edit Course';
      editBtn.addEventListener('click', async () => {
        const nextTitle = prompt('Course title:', data.course.title);
        if (!nextTitle || nextTitle.trim().length < 3) return;
        const nextDesc = prompt('Course description:', data.course.description || '');
        if (nextDesc === null) return;
        const nextPriceInr = prompt('Price (INR):', String(Math.round(data.course.price_paise / 100)));
        if (nextPriceInr === null) return;
        try {
          await api(`/courses/${data.course.id}`, {
            method: 'PUT',
            body: {
              title: nextTitle.trim(),
              description: nextDesc.trim(),
              price_paise: Math.max(0, Math.round(Number(nextPriceInr || 0) * 100)),
            },
          });
          showToast('Course updated!');
          loadCourses();
          openCourse(data.course.id);
        } catch (err) {
          showToast(err.message, true);
        }
      });
      actions.appendChild(editBtn);

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'btn btn-danger';
      deleteBtn.style.marginLeft = '8px';
      deleteBtn.textContent = 'Delete Course';
      deleteBtn.addEventListener('click', async () => {
        if (!confirm(`Delete "${data.course.title}" and all its lessons?`)) return;
        try {
          await api(`/courses/${data.course.id}`, { method: 'DELETE' });
          el('courseDetail').classList.add('hidden');
          state.activeCourse = null;
          showToast('Course deleted.');
          loadCourses();
        } catch (err) {
          showToast(err.message, true);
        }
      });
      actions.appendChild(deleteBtn);
    }

    el('addLessonForm').classList.toggle('hidden', !data.course.can_manage);

    if (state.user && data.course.is_enrolled) {
      el('progressPanel').classList.remove('hidden');
      await refreshProgress(courseId);
    } else {
      el('progressPanel').classList.add('hidden');
    }

    renderLessons(data.lessons, data.course.is_enrolled);
    el('courseDetail').scrollIntoView({ behavior: 'smooth' });

    if (state.user && data.course.is_enrolled) {
      await Promise.all([loadQuizzes(courseId), loadForum(courseId)]);
    } else {
      el('quizzesList').innerHTML = '<p class="muted">Enroll to take quizzes.</p>';
      el('threadsList').innerHTML = '<p class="muted">Enroll to join the discussion forum.</p>';
    }
  } catch (err) {
    showToast(err.message, true);
  }
}

async function handleEnrollOrPay(course) {
  if (!state.user) {
    showToast('Please sign in first to enroll.', true);
    return;
  }
  try {
    if (course.price_paise === 0) {
      await api(`/courses/${course.id}/enroll`, { method: 'POST' });
      showToast('Enrolled successfully!');
      return openCourse(course.id);
    }

    const order = await api('/payments/orders', {
      method: 'POST',
      body: { course_id: course.id },
    });

    if (typeof window.Razorpay !== 'function') {
      throw new Error('Razorpay Checkout script failed to load.');
    }

    const rzp = new window.Razorpay({
      key: order.key_id,
      amount: order.amount,
      currency: order.currency,
      name: 'EduIndia LMS',
      description: order.course_title,
      order_id: order.order_id,
      prefill: { name: state.user.name, email: state.user.email },
      handler: async (response) => {
        try {
          await api('/payments/verify', { method: 'POST', body: response });
          showToast('Payment verified! You are enrolled.');
          openCourse(course.id);
        } catch (err) {
          showToast(err.message, true);
        }
      },
    });
    rzp.open();
  } catch (err) {
    showToast(err.message, true);
  }
}

async function refreshProgress(courseId) {
  const prog = await api(`/courses/${courseId}/progress`);
  state.completedLessonIds = new Set(prog.completed_lesson_ids);
  el('progressText').textContent = `${prog.percent}% (${prog.completed_lessons}/${prog.total_lessons})`;
  el('progressFill').style.width = `${prog.percent}%`;
}

function renderLessons(lessons, enrolled) {
  const list = el('lessonsList');
  el('videoPlayerWrap').classList.add('hidden');
  if (!lessons.length) {
    list.innerHTML = '<p class="muted">No lessons uploaded yet.</p>';
    return;
  }

  list.innerHTML = lessons
    .map((l) => {
      const done = state.completedLessonIds.has(String(l.id));
      return `
      <div class="lesson-row">
        <div>
          <strong>${l.order_index}. ${escapeText(l.title)}</strong>
          ${done ? '<span class="badge">Completed</span>' : ''}
          ${l.locked ? '<div class="muted">Locked — enroll to watch</div>' : ''}
        </div>
        <div style="display:flex;gap:8px;">
          ${l.video_url ? `<button class="btn btn-ghost" data-play-url="${escapeText(l.video_url)}">Watch</button>` : ''}
          ${
            enrolled
              ? done
                ? `<button class="btn btn-ghost" data-uncomplete-lesson="${l.id}">Undo</button>`
                : `<button class="btn btn-primary" data-complete-lesson="${l.id}">Mark Done</button>`
              : ''
          }
        </div>
      </div>`;
    })
    .join('');

  list.querySelectorAll('[data-play-url]').forEach((btn) => {
    btn.addEventListener('click', () => {
      el('videoPlayer').src = btn.dataset.playUrl;
      el('videoPlayerWrap').classList.remove('hidden');
      el('videoPlayer').play().catch(() => {});
    });
  });

  list.querySelectorAll('[data-complete-lesson]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/lessons/${btn.dataset.completeLesson}/complete`, { method: 'POST' });
        showToast('Progress updated!');
        await openCourse(state.activeCourse.id);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  list.querySelectorAll('[data-uncomplete-lesson]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/lessons/${btn.dataset.uncompleteLesson}/complete`, { method: 'DELETE' });
        showToast('Lesson marked incomplete.');
        await openCourse(state.activeCourse.id);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

async function loadQuizzes(courseId) {
  const data = await api(`/courses/${courseId}/quizzes`);
  const wrap = el('quizzesList');
  if (!data.quizzes.length) {
    wrap.innerHTML = '<p class="muted">No quizzes added to this course yet.</p>';
    return;
  }

  wrap.innerHTML = data.quizzes
    .map(
      (q) => `
    <form class="subcard" data-quiz-id="${q.id}">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h4>${escapeText(q.title)} (Pass: ${q.pass_score_pct}%)</h4>
        ${
          q.best_score !== null
            ? `<span class="badge">Best: ${q.best_score}% ${q.has_passed ? '· Passed' : ''}</span>`
            : ''
        }
      </div>
      ${q.questions
        .map(
          (question, i) => `
        <div style="margin:12px 0;">
          <p style="margin:0 0 6px;font-weight:500;">${i + 1}. ${escapeText(question.prompt)}</p>
          ${question.options
            .map(
              (opt, idx) => `
            <label class="checkbox-row" style="font-weight:400;">
              <input type="radio" name="q_${question.id}" value="${idx}" required />
              <span>${escapeText(opt)}</span>
            </label>`
            )
            .join('')}
        </div>`
        )
        .join('')}
      <button type="submit" class="btn btn-primary">Submit Quiz</button>
    </form>`
    )
    .join('');

  wrap.querySelectorAll('form[data-quiz-id]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const quizId = form.dataset.quizId;
      const fd = new FormData(form);
      const answers = {};
      for (const [k, v] of fd.entries()) {
        if (k.startsWith('q_')) answers[k.slice(2)] = Number(v);
      }
      try {
        const res = await api(`/quizzes/${quizId}/attempts`, {
          method: 'POST',
          body: { answers },
        });
        showToast(
          `Score: ${res.attempt.score_pct}% (${res.correct_count}/${res.total_questions}) — ${
            res.attempt.passed ? 'Passed!' : 'Try again'
          }`,
          !res.attempt.passed
        );
        loadQuizzes(courseId);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

async function loadForum(courseId) {
  const data = await api(`/courses/${courseId}/threads`);
  const wrap = el('threadsList');
  if (!data.threads.length) {
    wrap.innerHTML = '<p class="muted">No discussions yet. Start the first thread!</p>';
    return;
  }

  wrap.innerHTML = data.threads
    .map((t) => {
      const canDelete =
        state.user && (state.user.role === 'admin' || String(t.user_id) === String(state.user.id));
      return `
    <div class="subcard">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <strong>${escapeText(t.title)}</strong>
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="muted">${escapeText(t.author_name)} (${escapeText(t.author_role)})</span>
          ${
            canDelete
              ? `<button class="btn btn-danger" style="padding:3px 8px;font-size:12px;" data-delete-thread="${t.id}">Delete</button>`
              : ''
          }
        </div>
      </div>
      <p style="margin:6px 0 10px;">${escapeText(t.body)}</p>
      ${t.replies
        .map(
          (r) => `
        <div class="reply-item">
          <strong>${escapeText(r.author_name)}:</strong> ${escapeText(r.body)}
        </div>`
        )
        .join('')}
      <form class="form-grid" data-reply-thread="${t.id}" style="margin-top:10px;grid-template-columns:1fr auto;">
        <input type="text" name="body" required placeholder="Write a reply..." />
        <button type="submit" class="btn btn-ghost">Reply</button>
      </form>
    </div>`;
    })
    .join('');

  wrap.querySelectorAll('[data-delete-thread]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this discussion thread and all replies?')) return;
      try {
        await api(`/threads/${btn.dataset.deleteThread}`, { method: 'DELETE' });
        showToast('Thread deleted.');
        loadForum(courseId);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  wrap.querySelectorAll('[data-reply-thread]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = new FormData(form).get('body');
      try {
        await api(`/threads/${form.dataset.replyThread}/replies`, {
          method: 'POST',
          body: { body },
        });
        showToast('Reply posted!');
        loadForum(courseId);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

// Event bindings
document.querySelectorAll('[data-auth-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-auth-tab]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const isLogin = btn.dataset.authTab === 'login';
    el('loginForm').classList.toggle('hidden', !isLogin);
    el('registerForm').classList.toggle('hidden', isLogin);
  });
});

document.querySelectorAll('[data-detail-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-detail-tab]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
    el(`tab-${btn.dataset.detailTab}`).classList.remove('hidden');
  });
});

el('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    const data = await api('/auth/login', {
      method: 'POST',
      body: { email: fd.get('email'), password: fd.get('password') },
    });
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem('eduindia_token', data.token);
    showToast(`Welcome back, ${data.user.name}!`);
    renderAuthState();
    loadCourses();
  } catch (err) {
    showToast(err.message, true);
  }
});

el('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    const data = await api('/auth/register', {
      method: 'POST',
      body: {
        name: fd.get('name'),
        email: fd.get('email'),
        password: fd.get('password'),
        role: fd.get('role'),
      },
    });
    state.token = data.token;
    state.user = data.user;
    localStorage.setItem('eduindia_token', data.token);
    showToast('Account created!');
    renderAuthState();
    loadCourses();
  } catch (err) {
    showToast(err.message, true);
  }
});

el('toggleCreateCourseBtn').addEventListener('click', () => {
  el('createCourseForm').classList.toggle('hidden');
});

el('createCourseForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    await api('/courses', {
      method: 'POST',
      body: {
        title: fd.get('title'),
        description: fd.get('description'),
        price_paise: Math.round(Number(fd.get('price_inr') || 0) * 100),
        is_published: Boolean(fd.get('is_published')),
      },
    });
    e.target.reset();
    el('createCourseForm').classList.add('hidden');
    showToast('Course created!');
    loadCourses();
  } catch (err) {
    showToast(err.message, true);
  }
});

el('addLessonForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.activeCourse) return;
  const fd = new FormData(e.target);
  try {
    await api(`/courses/${state.activeCourse.id}/lessons`, {
      method: 'POST',
      body: fd,
    });
    e.target.reset();
    showToast('Lesson uploaded!');
    openCourse(state.activeCourse.id);
  } catch (err) {
    showToast(err.message, true);
  }
});

el('generateCertBtn').addEventListener('click', async () => {
  if (!state.activeCourse) return;
  try {
    const data = await api(`/courses/${state.activeCourse.id}/certificate`, {
      method: 'POST',
    });
    const result = el('certResult');
    result.classList.remove('hidden');
    result.innerHTML = `
      <p><strong>Verification ID:</strong> <code>${escapeText(data.verification_code)}</code></p>
      <a class="btn btn-primary" href="${escapeText(data.download_url)}">Download PDF</a>
    `;
    showToast('Certificate ready!');
  } catch (err) {
    showToast(err.message, true);
  }
});

el('newThreadForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.activeCourse) return;
  const fd = new FormData(e.target);
  try {
    await api(`/courses/${state.activeCourse.id}/threads`, {
      method: 'POST',
      body: { title: fd.get('title'), body: fd.get('body') },
    });
    e.target.reset();
    showToast('Thread posted!');
    loadForum(state.activeCourse.id);
  } catch (err) {
    showToast(err.message, true);
  }
});

el('backToCatalog').addEventListener('click', () => {
  el('courseDetail').classList.add('hidden');
  state.activeCourse = null;
});

(async () => {
  await restoreSession();
  await loadCourses();
})();
