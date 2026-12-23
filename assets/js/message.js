/* =========================================================
   宜春 · 山水有约 —— 留言表单验证与留言墙
   交互点：必填校验、格式校验、实时错误提示、字数统计、
           校验汇总、提交成功反馈、留言墙即时更新
   ========================================================= */
(function () {
  'use strict';

  var form = document.querySelector('[data-message-form]');
  if (!form) return;

  var successPanel = document.querySelector('[data-form-success]');
  var successText = document.querySelector('[data-success-text]');
  var successClose = document.querySelector('[data-success-close]');
  var alertBox = document.querySelector('[data-form-alert]');
  var submitBtn = form.querySelector('[data-submit-btn]');
  var submitLabel = form.querySelector('[data-submit-label]');
  var messageCount = form.querySelector('[data-char-count]');
  var wall = document.querySelector('[data-message-wall]');
  var STORAGE_KEY = 'yichun-message-wall-v1';

  var touched = {};
  var submitted = false;

  var fields = {
    name: {
      input: form.querySelector('#name'),
      error: form.querySelector('#nameError'),
      validate: function (value) {
        var text = value.trim();
        if (!text) return '请填写你的称呼。';
        if (text.length < 2) return '称呼至少需要 2 个字符。';
        if (text.length > 20) return '称呼不能超过 20 个字符。';
        if (!/^[\u4e00-\u9fa5A-Za-z·\s]+$/.test(text)) return '称呼仅支持中文、英文字母和间隔号。';
        return '';
      }
    },
    email: {
      input: form.querySelector('#email'),
      error: form.querySelector('#emailError'),
      validate: function (value) {
        var text = value.trim();
        if (!text) return '请填写电子邮箱，方便我们回复你。';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text)) return '邮箱格式不正确，请检查后重试（例如 name@example.com）。';
        return '';
      }
    },
    phone: {
      input: form.querySelector('#phone'),
      error: form.querySelector('#phoneError'),
      validate: function (value) {
        var text = value.trim();
        if (!text) return '';
        if (!/^1[3-9]\d{9}$/.test(text)) return '请输入 11 位有效的手机号码，或留空。';
        return '';
      }
    },
    topic: {
      input: form.querySelector('#topic'),
      error: form.querySelector('#topicError'),
      validate: function (value) {
        if (!value) return '请选择一个留言主题。';
        return '';
      }
    },
    message: {
      input: form.querySelector('#message'),
      error: form.querySelector('#messageError'),
      validate: function (value) {
        var text = value.trim();
        if (!text) return '请写下你的留言内容。';
        if (text.length < 10) return '留言内容至少需要 10 个字，再多说一点吧。';
        if (text.length > 300) return '留言内容不能超过 300 个字。';
        return '';
      }
    },
    consent: {
      input: form.querySelector('#consent'),
      error: form.querySelector('#consentError'),
      validate: function (value, input) {
        if (!input.checked) return '请勾选同意，才能把留言展示在留言墙中。';
        return '';
      }
    }
  };

  var fieldOrder = ['name', 'email', 'phone', 'topic', 'message', 'consent'];

  function getGroup(field) {
    return field.input.closest('.form-group');
  }

  function setError(field, message) {
    var group = getGroup(field);

    if (message) {
      field.input.setAttribute('aria-invalid', 'true');
      if (group) group.classList.add('has-error');
      field.error.textContent = message;
    } else {
      field.input.removeAttribute('aria-invalid');
      if (group) group.classList.remove('has-error');
      field.error.textContent = '';
    }
  }

  function validateField(key) {
    var field = fields[key];
    if (!field) return true;

    var message = field.validate(field.input.value, field.input);
    setError(field, message);
    return !message;
  }

  function validateAll() {
    var firstInvalid = null;
    var invalidCount = 0;

    fieldOrder.forEach(function (key) {
      var valid = validateField(key);
      if (!valid) {
        invalidCount += 1;
        if (!firstInvalid) firstInvalid = fields[key];
      }
    });

    return { valid: invalidCount === 0, firstInvalid: firstInvalid, invalidCount: invalidCount };
  }

  function showAlert(message) {
    if (!alertBox) return;
    alertBox.textContent = message;
    alertBox.hidden = false;
  }

  function hideAlert() {
    if (!alertBox) return;
    alertBox.hidden = true;
    alertBox.textContent = '';
  }

  function updateCharCount() {
    if (!messageCount || !fields.message) return;
    var length = fields.message.input.value.length;
    messageCount.textContent = length + ' / 300';
    messageCount.classList.toggle('is-near', length > 270);
  }

  /* ---------- 实时校验 ---------- */
  fieldOrder.forEach(function (key) {
    var field = fields[key];

    field.input.addEventListener('blur', function () {
      touched[key] = true;
      validateField(key);
    });

    var eventName = field.input.tagName === 'SELECT' || field.input.type === 'checkbox' ? 'change' : 'input';
    field.input.addEventListener(eventName, function () {
      if (key === 'message') updateCharCount();
      if (submitted || touched[key]) validateField(key);
    });
  });

  /* ---------- 提交 ---------- */
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    submitted = true;

    var result = validateAll();
    if (!result.valid) {
      showAlert('还有 ' + result.invalidCount + ' 项内容需要修改，请查看下方标红的提示。');
      if (result.firstInvalid) {
        result.firstInvalid.input.focus();
      }
      return;
    }

    hideAlert();

    var payload = {
      name: fields.name.input.value.trim(),
      email: fields.email.input.value.trim(),
      phone: fields.phone.input.value.trim(),
      topic: fields.topic.input.value,
      message: fields.message.input.value.trim(),
      date: new Date().toISOString()
    };

    if (submitBtn) submitBtn.classList.add('is-loading');
    if (submitBtn) submitBtn.disabled = true;
    if (submitLabel) submitLabel.textContent = '正在提交…';

    window.setTimeout(function () {
      addMessageToWall(payload, true);
      showSuccess(payload);
      resetForm();
      if (submitBtn) submitBtn.disabled = false;
      if (submitBtn) submitBtn.classList.remove('is-loading');
      if (submitLabel) submitLabel.textContent = '提交留言';
    }, 650);
  });

  function showSuccess(payload) {
    if (!successPanel) return;
    if (successText) {
      successText.textContent = '谢谢，' + payload.name + '！你的「' + payload.topic + '」留言已展示在下方留言墙中。本表单为课程演示，不会真正发送邮件。';
    }
    successPanel.classList.add('is-visible');
    successPanel.setAttribute('tabindex', '-1');
    successPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(function () {
      successPanel.focus({ preventScroll: true });
    }, 320);
  }

  if (successClose) {
    successClose.addEventListener('click', function () {
      if (successPanel) successPanel.classList.remove('is-visible');
      var first = form.querySelector('#name');
      if (first) first.focus();
    });
  }

  function resetForm() {
    form.reset();
    submitted = false;
    touched = {};

    fieldOrder.forEach(function (key) {
      var field = fields[key];
      setError(field, '');
    });

    updateCharCount();
    hideAlert();
  }

  /* ---------- 留言墙 ---------- */
  function getFirstChar(name) {
    var chars = Array.from(name.trim());
    return chars.length ? chars[0].toUpperCase() : '访';
  }

  function formatDate(isoString) {
    var date = new Date(isoString);
    if (isNaN(date.getTime())) return '刚刚';
    return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  function createWallCard(item, isNew) {
    var article = document.createElement('article');
    article.className = 'wall-card' + (isNew ? ' is-new' : '');
    if (isNew) article.setAttribute('data-new-message', 'true');

    var head = document.createElement('div');
    head.className = 'wall-card__head';

    var avatar = document.createElement('span');
    avatar.className = 'wall-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = getFirstChar(item.name || '游客');

    var meta = document.createElement('div');
    meta.className = 'wall-meta';

    var strong = document.createElement('strong');
    strong.textContent = item.name || '游客';

    var dateLabel = document.createElement('span');
    dateLabel.textContent = '网页留言 · ' + formatDate(item.date);

    meta.appendChild(strong);
    meta.appendChild(dateLabel);
    head.appendChild(avatar);
    head.appendChild(meta);

    var topic = document.createElement('span');
    topic.className = 'wall-topic';
    topic.textContent = item.topic || '其他';

    var paragraph = document.createElement('p');
    paragraph.textContent = item.message || '';

    var time = document.createElement('time');
    time.setAttribute('datetime', item.date || '');
    time.textContent = formatDate(item.date);
    if (!item.date || isNaN(new Date(item.date).getTime())) {
      time.removeAttribute('datetime');
    }

    article.appendChild(head);
    article.appendChild(topic);
    article.appendChild(paragraph);
    article.appendChild(time);
    return article;
  }

  function trimWall() {
    if (!wall) return;
    var cards = wall.querySelectorAll('.wall-card');
    if (cards.length > 6) {
      for (var i = cards.length - 1; i >= 6; i -= 1) {
        cards[i].parentNode.removeChild(cards[i]);
      }
    }
  }

  function readStoredMessages() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (item) {
        return item && typeof item.name === 'string' && typeof item.message === 'string';
      }).slice(0, 6);
    } catch (error) {
      return [];
    }
  }

  function writeStoredMessages(messages) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(0, 6)));
    } catch (error) {
      // 浏览器禁用了本地存储时，留言墙仍可在当前页面内即时展示
    }
  }

  function addMessageToWall(payload, isNew) {
    if (!wall) return;

    var card = createWallCard(payload, isNew);
    wall.insertBefore(card, wall.firstChild);
    trimWall();

    if (isNew) {
      var stored = readStoredMessages();
      stored.unshift({
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        topic: payload.topic,
        message: payload.message,
        date: payload.date
      });
      writeStoredMessages(stored);
    }
  }

  // 页面打开时，恢复本机保存的留言
  var storedMessages = readStoredMessages();
  storedMessages.slice().reverse().forEach(function (item) {
    // 倒序插入，保证最新一条在最前
    if (wall) wall.insertBefore(createWallCard(item, false), wall.firstChild);
  });
  trimWall();

  updateCharCount();
})();
