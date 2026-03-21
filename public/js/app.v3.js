$(document).ready(function () {
  // ===== 인증 상태 관리 =====
  var currentUser = null; // { id, username, profileId }
  var socket = null;

  function getToken() {
    return localStorage.getItem('token');
  }

  function setToken(token) {
    localStorage.setItem('token', token);
    applyAuthHeader();
  }

  function clearAuth() {
    localStorage.removeItem('token');
    currentUser = null;
    disconnectSocket();
    applyAuthHeader();
    updateAuthUI();
  }

  // ===== WebSocket 관리 =====
  function connectSocket() {
    var token = getToken();
    if (!token || socket) return;

    socket = io({ auth: { token: token } });

    socket.on('notification', function (data) {
      showToast(data);
      updateNotifBadge();
    });

    socket.on('disconnect', function () {
      socket = null;
    });
  }

  function disconnectSocket() {
    if (socket) {
      socket.disconnect();
      socket = null;
    }
  }

  // ===== 토스트 알림 =====
  function showToast(data) {
    var typeClass = '';
    if (data.type === 'date_request_accepted') typeClass = ' toast-accepted';
    else if (data.type === 'date_request_rejected') typeClass = ' toast-rejected';

    var toast = $('<div class="toast' + typeClass + '">' +
      '<div class="toast-message">' + escapeHtml(data.message) + '</div>' +
      '<div class="toast-time">방금 전</div>' +
    '</div>');

    $('#toastContainer').append(toast);

    toast.on('click', function () {
      $(this).addClass('fade-out');
      setTimeout(function () { toast.remove(); }, 300);
      navigateTo('/notifications');
    });

    setTimeout(function () {
      toast.addClass('fade-out');
      setTimeout(function () { toast.remove(); }, 300);
    }, 5000);
  }

  function escapeHtml(str) {
    return $('<div>').text(str).html();
  }

  // ===== 알림 뱃지 =====
  function updateNotifBadge() {
    if (!currentUser) {
      $('#notifBadge').hide();
      return;
    }
    $.get('/api/notifications/unread-count', function (count) {
      if (count > 0) {
        $('#notifBadge').text(count > 99 ? '99+' : count).show();
      } else {
        $('#notifBadge').hide();
      }
    });
  }

  // AJAX 전역 헤더 설정
  function applyAuthHeader() {
    var token = getToken();
    if (token) {
      $.ajaxSetup({ headers: { 'Authorization': 'Bearer ' + token } });
    } else {
      $.ajaxSetup({ headers: {} });
    }
  }

  // 페이지 로드 시 즉시 적용
  applyAuthHeader();

  function loadCurrentUser(callback) {
    var token = getToken();
    if (!token) {
      currentUser = null;
      updateAuthUI();
      if (callback) callback();
      return;
    }

    $.ajax({
      url: '/api/auth/me',
      method: 'GET',
      success: function (user) {
        currentUser = user;
        updateAuthUI();
        if (callback) callback();
      },
      error: function () {
        clearAuth();
        if (callback) callback();
      }
    });
  }

  function updateAuthUI() {
    if (currentUser) {
      $('#navRegister').hide();
      $('#navUserMenu').show();
      $('#navUsername').text(currentUser.username);
      $('#homeGuest').hide();
      $('#homeUser').show();
      connectSocket();
      updateNotifBadge();

      if (currentUser.profileId) {
        $('#homeProfileForm').hide();
        $('#homeMyProfile').hide();
        loadMyProfile(currentUser.profileId);
      } else {
        $('#homeMyProfile').hide();
        $('#homeProfileForm').show();
      }
    } else {
      $('#navRegister').show();
      $('#navUserMenu').hide();
      $('#homeGuest').show();
      $('#homeUser').hide();
    }
  }

  function loadMyProfile(profileId) {
    $.get('/api/profiles/' + profileId, function (p) {
      // 홈에서는 사주 결과만 표시
      showMySajuResult(p.saju, false);
    });
  }

  // 네비 드롭다운
  $('#navUserBtn').on('click', function (e) {
    e.stopPropagation();
    $('#navDropdown').toggleClass('show');
  });

  $(document).on('click', function () {
    $('#navDropdown').removeClass('show');
  });

  $('#navMyProfile').on('click', function (e) {
    e.preventDefault();
    $('#navDropdown').removeClass('show');
    if (currentUser && currentUser.profileId) {
      window.location.href = '/profile/' + currentUser.profileId;
    } else {
      window.location.href = '/';
    }
  });

  $('#navLogout').on('click', function (e) {
    e.preventDefault();
    $('#navDropdown').removeClass('show');
    clearAuth();
    navigateTo('/');
  });

  // 알림 벨 클릭
  $('#navNotifBtn').on('click', function () {
    navigateTo('/notifications');
  });

  // 하단 네비 "내 프로필" 클릭
  $('#bottomNavProfile').on('click', function (e) {
    e.preventDefault();
    if (currentUser && currentUser.profileId) {
      window.location.href = '/profile/' + currentUser.profileId;
    } else {
      navigateTo('/');
    }
  });

  // ===== 날짜/시간 셀렉트 옵션 생성 =====
  (function () {
    var yearSel = $('#birthYear');
    var thisYear = new Date().getFullYear();
    for (var y = thisYear; y >= 1940; y--) {
      yearSel.append('<option value="' + y + '">' + y + '년</option>');
    }

    var monthSel = $('#birthMonth');
    for (var mo = 1; mo <= 12; mo++) {
      monthSel.append('<option value="' + mo + '">' + mo + '월</option>');
    }

    function updateDays() {
      var y = parseInt($('#birthYear').val(), 10) || 2000;
      var mo = parseInt($('#birthMonth').val(), 10) || 1;
      var maxDay = new Date(y, mo, 0).getDate();
      var curDay = $('#birthDay').val();
      var daySel = $('#birthDay');
      daySel.find('option:not(:first)').remove();
      for (var d = 1; d <= maxDay; d++) {
        daySel.append('<option value="' + d + '">' + d + '일</option>');
      }
      if (curDay && parseInt(curDay, 10) <= maxDay) {
        daySel.val(curDay);
      }
    }
    $('#birthYear, #birthMonth').on('change', updateDays);
    updateDays();

    var sijin = ['자시','','축시','','인시','','묘시','','진시','','사시','','오시','','미시','','신시','','유시','','술시','','해시',''];
    var hourSel = $('#birthHour');
    for (var h = 0; h < 24; h++) {
      var label = h + '시';
      if (sijin[h]) label += ' (' + sijin[h] + ')';
      hourSel.append('<option value="' + h + '">' + label + '</option>');
    }

    var minSel = $('#birthMinute');
    for (var mi = 0; mi < 60; mi++) {
      var v = String(mi).padStart(2, '0');
      minSel.append('<option value="' + v + '">' + v + '분</option>');
    }
  })();

  // ===== 날짜/시간 헬퍼 =====
  function getBirthDate() {
    var y = $('#birthYear').val();
    var m = $('#birthMonth').val();
    var d = $('#birthDay').val();
    if (!y || !m || !d) return '';
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }

  function setBirthDate(dateStr) {
    if (!dateStr) return;
    var parts = dateStr.split('-').map(Number);
    $('#birthYear').val(String(parts[0]));
    $('#birthMonth').val(String(parts[1])).trigger('change');
    setTimeout(function () { $('#birthDay').val(String(parts[2])); }, 0);
  }

  function getBirthTime() {
    var h = $('#birthHour').val();
    var m = $('#birthMinute').val();
    if (h === null || h === '' || m === null || m === '') return '';
    return String(h).padStart(2, '0') + ':' + m;
  }

  function setBirthTime(timeStr) {
    if (!timeStr) return;
    var parts = timeStr.split(':');
    $('#birthHour').val(String(parseInt(parts[0], 10)));
    $('#birthMinute').val(parts[1] && parts[1].length === 2 ? parts[1] : '00');
  }

  // ===== SPA 링크 인터셉트 =====
  $(document).on('click', 'a', function (e) {
    var href = $(this).attr('href');
    if (!href) return;
    // 외부 링크, API, 파일(확장자 있는) 링크는 그대로
    if (href.startsWith('http') || href.startsWith('/api') || href.match(/\.\w+$/)) return;
    if (href.startsWith('/')) {
      e.preventDefault();
      navigateTo(href);
    }
  });

  // ===== 라우터 =====
  function navigateTo(path) {
    history.pushState(null, '', path);
    navigate();
  }

  function navigate() {
    var path = location.pathname;
    var parts = path.substring(1).split('/'); // '/browse' → ['browse']
    var view = parts[0] || 'home';

    $('.view').hide();
    $('.nav-link').removeClass('active');
    $('.nav-link[data-view="' + view + '"]').addClass('active');

    // 하단 네비 active 처리
    $('.bottom-nav-item').removeClass('active');
    if (view === 'profile' && currentUser && currentUser.profileId === parseInt(parts[1])) {
      $('.bottom-nav-item[data-view="myprofile"]').addClass('active');
    } else {
      $('.bottom-nav-item[data-view="' + view + '"]').addClass('active');
    }

    switch (view) {
      case 'register':
        $('#view-register').show();
        break;
      case 'browse':
        $('#view-browse').show();
        loadBrowseView();
        break;
      case 'profile':
        $('#view-profile').show();
        loadProfileView(parseInt(parts[1]));
        break;
      case 'compatibility':
        $('#view-compatibility').show();
        loadCompatibilityView(parseInt(parts[1]), parseInt(parts[2]));
        break;
      case 'notifications':
        $('#view-notifications').show();
        loadNotificationsView();
        break;
      default:
        $('#view-home').show();
        break;
    }

    window.scrollTo(0, 0);
  }

  $(window).on('popstate', navigate);

  // 초기 로드: 유저 확인 후 라우팅
  loadCurrentUser(function () {
    navigate();
  });

  // ===== 회원가입 =====
  $('#registerForm').on('submit', function (e) {
    e.preventDefault();

    var username = $('#regUsername').val().trim();
    var password = $('#regPassword').val();
    var passwordConfirm = $('#regPasswordConfirm').val();

    if (!username || !password) {
      alert('사용자명과 비밀번호를 입력하세요.');
      return;
    }

    if (password !== passwordConfirm) {
      alert('비밀번호가 일치하지 않습니다.');
      return;
    }

    if (password.length < 4) {
      alert('비밀번호는 4자 이상이어야 합니다.');
      return;
    }

    $.ajax({
      url: '/api/auth/register',
      method: 'POST',
      contentType: 'application/json',
      data: JSON.stringify({ username: username, password: password }),
      success: function (data) {
        setToken(data.accessToken);
        loadCurrentUser(function () {
          navigateTo('/');
        });
      },
      error: function (xhr) {
        var msg = xhr.responseJSON && xhr.responseJSON.message
          ? xhr.responseJSON.message
          : '회원가입에 실패했습니다.';
        alert(msg);
      }
    });
  });

  // ===== 로그인 =====
  $('#loginForm').on('submit', function (e) {
    e.preventDefault();

    var username = $('#loginUsername').val().trim();
    var password = $('#loginPassword').val();

    if (!username || !password) {
      alert('사용자명과 비밀번호를 입력하세요.');
      return;
    }

    $.ajax({
      url: '/api/auth/login',
      method: 'POST',
      contentType: 'application/json',
      data: JSON.stringify({ username: username, password: password }),
      success: function (data) {
        setToken(data.accessToken);
        loadCurrentUser(function () {
          navigateTo('/');
        });
      },
      error: function (xhr) {
        var msg = xhr.responseJSON && xhr.responseJSON.message
          ? xhr.responseJSON.message
          : '로그인에 실패했습니다.';
        alert(msg);
      }
    });
  });

  // ===== 프로필 삭제 (홈 화면) =====
  $(document).on('click', '#deleteMyProfileBtn', function () {
    var profileId = $(this).data('id');
    if (!confirm('정말 프로필을 삭제하시겠습니까?')) return;

    $.ajax({
      url: '/api/profiles/' + profileId,
      method: 'DELETE',
      success: function () {
        loadCurrentUser(function () {
          navigateTo('/');
        });
      },
      error: function (xhr) {
        if (xhr.status === 401) {
          alert('로그인이 필요합니다.');
          navigateTo('/');
        } else {
          alert('프로필 삭제에 실패했습니다.');
        }
      }
    });
  });

  // ===== 프로필 등록 =====
  $('#profileForm').on('submit', function (e) {
    e.preventDefault();

    var name = $('#name').val().trim();
    var gender = $('input[name="gender"]:checked').val();
    var birthDate = getBirthDate();
    var birthTime = getBirthTime();
    var bio = $('#bio').val().trim();
    var interestsStr = $('#interests').val().trim();
    var interests = interestsStr ? interestsStr.split(',').map(function (s) { return s.trim(); }).filter(Boolean) : [];

    if (!name || !birthDate || !birthTime) {
      alert('이름, 생년월일, 시간은 필수 입력입니다.');
      return;
    }

    var editId = $('#profileForm').data('edit-id');
    var payload = { name: name, gender: gender, birthDate: birthDate, birthTime: birthTime, bio: bio, interests: interests };

    if (editId) {
      // 수정 모드
      $.ajax({
        url: '/api/profiles/' + editId,
        method: 'PATCH',
        contentType: 'application/json',
        data: JSON.stringify(payload),
        success: function (profile) {
          $('#profileForm').removeData('edit-id');
          $('#profileForm .btn-primary').text('프로필 등록하기');
          loadCurrentUser(function () {
            showMySajuResult(profile.saju, false);
          });
        },
        error: function (xhr) {
          if (xhr.status === 401) {
            alert('로그인이 필요합니다.');
            navigateTo('/');
          } else if (xhr.status === 403) {
            alert('본인의 프로필만 수정할 수 있습니다.');
          } else {
            alert('프로필 수정에 실패했습니다.');
          }
        }
      });
    } else {
      // 등록 모드
      $.ajax({
        url: '/api/profiles',
        method: 'POST',
        contentType: 'application/json',
        data: JSON.stringify(payload),
        success: function (profile) {
          loadCurrentUser(function () {
            showMySajuResult(profile.saju, true);
          });
        },
        error: function (xhr) {
          if (xhr.status === 401) {
            alert('로그인이 필요합니다.');
            navigateTo('/');
          } else {
            alert('프로필 등록에 실패했습니다.');
          }
        }
      });
    }
  });

  // ===== 내 사주만 보기 =====
  $('#sajuOnlyBtn').on('click', function () {
    var name = $('#name').val().trim();
    var gender = $('input[name="gender"]:checked').val();
    var birthDate = getBirthDate();
    var birthTime = getBirthTime();

    if (!name || !birthDate || !birthTime) {
      alert('이름, 생년월일, 시간은 필수 입력입니다.');
      return;
    }

    $.ajax({
      url: '/api/saju',
      method: 'POST',
      contentType: 'application/json',
      data: JSON.stringify({ name: name, gender: gender, birthDate: birthDate, birthTime: birthTime }),
      success: function (saju) {
        showMySajuResult(saju, false);
      },
      error: function () {
        alert('사주 계산에 실패했습니다.');
      }
    });
  });

  // ===== 탐색 뷰 =====
  function loadBrowseView() {
    $.get('/api/profiles', function (profiles) {
      var select = $('#myProfileSelect');
      select.empty();

      if (profiles.length < 2) {
        $('#matchesGrid').empty();
        $('#noMatchMsg').show();
        return;
      }

      $('#noMatchMsg').hide();

      var savedId = currentUser && currentUser.profileId
        ? String(currentUser.profileId)
        : localStorage.getItem('myProfileId');

      profiles.forEach(function (p) {
        var opt = $('<option>').val(p.id).text(p.name + ' (' + p.birthDate + ')');
        select.append(opt);
      });
      if (savedId && select.find('option[value="' + savedId + '"]').length) {
        select.val(savedId);
      }

      loadMatches(select.val());

      select.off('change').on('change', function () {
        localStorage.setItem('myProfileId', $(this).val());
        loadMatches($(this).val());
      });
    });
  }

  function loadMatches(profileId) {
    if (!profileId) return;
    localStorage.setItem('myProfileId', profileId);

    $.get('/api/profiles/' + profileId + '/matches', function (matches) {
      var grid = $('#matchesGrid');
      grid.empty();

      matches.forEach(function (m) {
        var ratingClass = getRatingClass(m.rating);
        var interestTags = m.interests.slice(0, 3).map(function (i) {
          return '<span class="tag">' + i + '</span>';
        }).join('');

        var dateRequestBtn = currentUser
          ? '<button class="btn btn-sm btn-date-request" data-user-id="' + m.userId + '" data-name="' + escapeHtml(m.name) + '">데이트 신청</button>'
          : '';

        var card = '<div class="match-card ' + ratingClass + '" data-id1="' + profileId + '" data-id2="' + m.profileId + '">' +
          '<div class="match-card-header">' +
            '<div class="match-score-badge ' + ratingClass + '">' + m.compatibilityScore + '<small>점</small></div>' +
            '<div class="match-rating">' + m.rating + '</div>' +
          '</div>' +
          '<div class="match-card-body">' +
            '<div class="match-avatar">' +
              (m.profileImageUrl
                ? '<img src="' + m.profileImageUrl + '" alt="' + escapeHtml(m.name) + '" class="profile-img">'
                : '<span class="match-avatar-initial">' + m.name.charAt(0) + '</span>') +
            '</div>' +
            '<div class="match-card-body-text">' +
              '<h3>' + m.name + '</h3>' +
              '<div class="match-meta">' +
                '<span>' + m.birthYear + '년생</span>' +
                '<span>' + (m.gender === 'male' ? '남' : '여') + '</span>' +
                '<span>' + m.dayMasterName + '</span>' +
              '</div>' +
              '<p class="match-bio">' + (m.bio || '') + '</p>' +
              '<div class="match-tags">' + interestTags + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="match-card-footer">' +
            '<a href="/compatibility/' + profileId + '/' + m.profileId + '" class="btn btn-sm btn-primary">궁합 상세보기</a>' +
            '<a href="/profile/' + m.profileId + '" class="btn btn-sm btn-outline">프로필 보기</a>' +
            dateRequestBtn +
          '</div>' +
        '</div>';
        grid.append(card);
      });
    });
  }

  // ===== 프로필 상세 뷰 =====
  function loadProfileView(id) {
    $.get('/api/profiles/' + id, function (p) {
      var genderText = p.gender === 'male' ? '남성' : '여성';
      var interestTags = p.interests.map(function (i) { return '<span class="tag">' + i + '</span>'; }).join('');

      var dateReqBtn = (currentUser && p.userId && currentUser.id !== p.userId)
        ? '<button class="btn-date-request" data-user-id="' + p.userId + '" data-name="' + escapeHtml(p.name) + '">데이트 신청</button>'
        : '';

      var isMyProfile = currentUser && currentUser.profileId === id;

      var sajuName = p.saju && p.saju.interpretation && p.saju.interpretation.dayMaster
        ? p.saju.interpretation.dayMaster.hanja + ' (' + p.saju.interpretation.dayMaster.name + ')'
        : '';
      var destinyType = p.saju && p.saju.interpretation && p.saju.interpretation.totalFortune
        ? p.saju.interpretation.totalFortune.destinyType
        : '';

      var html = '<div class="my-profile-card">' +
        '<div class="my-profile-top">' +
          '<div class="my-profile-avatar">' +
            (p.profileImageUrl
              ? '<img src="' + p.profileImageUrl + '" alt="' + escapeHtml(p.name) + '" class="profile-img">'
              : p.name.charAt(0)) +
          '</div>' +
          '<div class="my-profile-info">' +
            '<h2 class="my-profile-name">' + p.name + '</h2>' +
            '<div class="my-profile-meta">' +
              '<span>' + genderText + '</span>' +
              '<span>' + p.birthDate + '</span>' +
              '<span>' + p.birthTime + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        (sajuName ? '<div class="my-profile-saju-summary">' +
          '<div class="saju-chip"><span class="saju-chip-label">일간</span>' + sajuName + '</div>' +
          '<div class="saju-chip"><span class="saju-chip-label">격국</span>' + destinyType + '</div>' +
        '</div>' : '') +
        (p.bio ? '<p class="my-profile-bio">' + p.bio + '</p>' : '') +
        '<div class="my-profile-tags">' + interestTags + '</div>' +
        '<div class="my-profile-actions">' +
          '<a href="/browse" class="btn btn-primary btn-sm">인연 탐색하기</a>' +
          dateReqBtn +
          (isMyProfile ? '<button type="button" id="deleteProfileBtn" class="btn btn-text btn-sm" data-id="' + p.id + '">프로필 삭제</button>' : '') +
        '</div>' +
        (isMyProfile ? '<input type="file" id="profileImageInput" accept="image/*" style="display:none">' : '') +
      '</div>';

      html += '<a href="/" class="btn btn-outline">홈으로 돌아가기</a>';

      $('#profileDetail').html(html);

      // Profile image upload
      if (isMyProfile) {
        $('#profileDetail').find('.my-profile-avatar').css('cursor', 'pointer').attr('title', '클릭하여 프로필 사진 변경').on('click', function() {
          $('#profileImageInput').click();
        });

        $('#profileImageInput').on('change', function() {
          var file = this.files[0];
          if (!file) return;
          if (file.size > 5 * 1024 * 1024) {
            showToast('5MB 이하의 이미지만 업로드 가능합니다.', 'error');
            return;
          }
          var formData = new FormData();
          formData.append('image', file);
          $.ajax({
            url: '/api/profiles/' + id + '/image',
            type: 'POST',
            data: formData,
            processData: false,
            contentType: false,
            headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') },
            success: function(res) {
              showToast('프로필 사진이 변경되었습니다.', 'success');
              loadProfileView(id); // reload
            },
            error: function() {
              showToast('이미지 업로드에 실패했습니다.', 'error');
            }
          });
        });
      }

      // 프로필 삭제
      $('#deleteProfileBtn').on('click', function () {
        var profileId = $(this).data('id');
        if (!confirm('정말 프로필을 삭제하시겠습니까?')) return;
        $.ajax({
          url: '/api/profiles/' + profileId,
          method: 'DELETE',
          success: function () {
            loadCurrentUser(function () {
              window.location.href = '/';
            });
          },
          error: function () { alert('프로필 삭제에 실패했습니다.'); }
        });
      });
    });
  }

  function makeBar(cls, label, count, max) {
    var h = Math.round(count / max * 80);
    return '<div class="chart-bar ' + cls + '">' +
      '<div class="bar-fill" style="height:' + h + 'px"></div>' +
      '<span class="bar-label">' + label + '</span>' +
      '<span class="bar-count">' + count + '</span>' +
    '</div>';
  }

  // ===== 궁합 결과 뷰 =====
  function loadCompatibilityView(id1, id2) {
    $.get('/api/compatibility/' + id1 + '/' + id2, function (result) {
      var ratingClass = getRatingClass(result.rating);

      var html = '<div class="compat-header">' +
        '<h2>궁합 분석 결과</h2>' +
      '</div>';

      // 점수 표시
      html += '<div class="score-section">' +
        '<div class="score-circle ' + ratingClass + '">' +
          '<span class="score-num">' + result.totalScore + '</span>' +
          '<span class="score-unit">점</span>' +
        '</div>' +
        '<div class="score-rating ' + ratingClass + '">' + result.rating + '</div>' +
        '<p class="score-summary">' + result.summary + '</p>' +
      '</div>';

      // 카테고리별 분석
      html += '<div class="categories-section"><h3>카테고리별 분석</h3>';
      result.categories.forEach(function (cat) {
        var pct = cat.maxScore > 0 ? Math.round(cat.score / cat.maxScore * 100) : 0;
        var barClass = cat.score < 0 ? 'negative' : (pct >= 60 ? 'high' : (pct >= 30 ? 'medium' : 'low'));

        if (cat.maxScore === 0) {
          pct = cat.score === 0 ? 100 : Math.max(0, 100 + cat.score * 10);
          barClass = cat.score === 0 ? 'high' : (cat.score >= -3 ? 'medium' : 'negative');
        }

        html += '<div class="category-card">' +
          '<div class="cat-header">' +
            '<h4>' + cat.name + '</h4>' +
            '<span class="cat-score">' + cat.score + '/' + cat.maxScore + '</span>' +
          '</div>' +
          '<div class="cat-bar-wrap"><div class="cat-bar ' + barClass + '" style="width:' + Math.abs(pct) + '%"></div></div>' +
          '<p class="cat-desc">' + cat.description + '</p>';

        if (cat.details && cat.details.length > 0) {
          html += '<div class="cat-details">';
          cat.details.forEach(function (d) {
            html += '<div class="detail-item">' +
              '<span class="detail-label">' + d.label + '</span>' +
              '<span class="detail-effect">' + d.effect + '</span>' +
            '</div>';
          });
          html += '</div>';
        }

        html += '</div>';
      });
      html += '</div>';

      // 장점 & 도전
      html += '<div class="insights-grid">' +
        '<div class="insight-card strengths-card">' +
          '<h3>강점</h3>' +
          '<ul>' + result.strengths.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ul>' +
        '</div>' +
        '<div class="insight-card challenges-card">' +
          '<h3>도전 과제</h3>' +
          '<ul>' + result.challenges.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ul>' +
        '</div>' +
      '</div>';

      // 조언
      html += '<div class="advice-section">' +
        '<h3>연애 조언</h3>' +
        '<p>' + result.advice + '</p>' +
      '</div>';

      html += '<a href="/browse" class="btn btn-outline">목록으로 돌아가기</a>';

      $('#compatibilityDetail').html(html);
    });
  }

  // ===== 내 사주 결과 표시 =====
  var cachedSaju = null;

  function showMySajuResult(saju, registered) {
    cachedSaju = saju;
    var container = $('#mySajuResult');
    var genderText = saju.gender === 'male' ? '남성' : '여성';

    var html = '';

    if (registered) {
      html += '<div class="saju-result-notice">' +
        '<p>' + saju.name + '님의 프로필이 등록되었습니다!</p>' +
        '<a href="/browse" class="btn btn-sm btn-primary">인연 탐색하러 가기</a>' +
      '</div>';
    }

    html += '<h2>' + saju.name + '님</h2>' +
      '<p class="birth-info">' + saju.birthDate + ' ' + saju.birthTime + ' 출생 (' + genderText + ')</p>';

    // 탭 UI
    html += '<div class="home-tabs">' +
      '<button class="home-tab active" data-tab="saju">사주팔자</button>' +
      '<button class="home-tab" data-tab="yearly">신년운세</button>' +
    '</div>';

    html += '<div id="tabSaju" class="tab-content">';
    html += buildSajuContent(saju);
    html += '</div>';

    html += '<div id="tabYearly" class="tab-content" style="display:none;">' +
      '<div class="section-card" style="text-align:center;padding:40px;"><p style="color:#999;">운세를 불러오는 중...</p></div>' +
    '</div>';

    container.html(html).fadeIn();

    // 탭 클릭 이벤트
    container.off('click', '.home-tab').on('click', '.home-tab', function () {
      var tab = $(this).data('tab');
      container.find('.home-tab').removeClass('active');
      $(this).addClass('active');
      container.find('.tab-content').hide();
      container.find('#tab' + tab.charAt(0).toUpperCase() + tab.slice(1)).show();

      if (tab === 'yearly' && !container.data('yearly-loaded')) {
        loadYearlyFortune(saju);
        container.data('yearly-loaded', true);
      }
    });

    if (registered) {
      $('html, body').animate({ scrollTop: container.offset().top - 80 }, 400);
    }
  }

  function loadYearlyFortune(saju) {
    var year = new Date().getFullYear();
    $.ajax({
      url: '/api/saju/yearly',
      method: 'POST',
      contentType: 'application/json',
      data: JSON.stringify({ saju: saju, year: year }),
      success: function (fortune) {
        $('#tabYearly').html(buildYearlyContent(fortune, saju.name));
      },
      error: function () {
        $('#tabYearly').html('<div class="section-card"><p style="color:#d63031;">신년운세를 불러오는데 실패했습니다.</p></div>');
      }
    });
  }

  function buildYearlyContent(f, name) {
    var html = '<div class="section-card">' +
      '<h3>' + f.year + '년 ' + name + '님의 운세</h3>' +
      '<p class="section-desc">' + f.yearPillar.천간 + f.yearPillar.지지 + '(' + f.yearPillar.천간한자 + f.yearPillar.지지한자 + ')년</p>' +
      '<p style="color:#555;line-height:1.8;margin-top:12px;">' + f.summary + '</p>' +
    '</div>';

    // 전체운
    html += '<div class="section-card"><h3>전체운</h3><p style="color:#666;line-height:1.8;">' + f.overall + '</p></div>';

    // 운세 카드 4개
    html += '<div class="fortune-grid">' +
      '<div class="fortune-card"><h4>재물운</h4><p>' + f.wealth + '</p></div>' +
      '<div class="fortune-card"><h4>연애운</h4><p>' + f.love + '</p></div>' +
      '<div class="fortune-card"><h4>직업운</h4><p>' + f.career + '</p></div>' +
      '<div class="fortune-card"><h4>사업운</h4><p>' + f.business + '</p></div>' +
      '<div class="fortune-card"><h4>건강운</h4><p>' + f.health + '</p></div>' +
    '</div>';

    // 행운 요소
    html += '<div class="section-card"><h3>행운의 요소</h3>' +
      '<div class="fortune-detail-grid">' +
        '<div class="fortune-detail-card"><h4>행운의 색</h4><p>' + f.luckyColor + '</p></div>' +
        '<div class="fortune-detail-card"><h4>행운의 숫자</h4><p>' + f.luckyNumber + '</p></div>' +
        '<div class="fortune-detail-card"><h4>행운의 방향</h4><p>' + f.luckyDirection + '</p></div>' +
      '</div>' +
    '</div>';

    // 월별 운세
    html += '<div class="section-card"><h3>월별 운세</h3>';
    html += '<div class="cycles-timeline">';
    f.monthlyHighlight.forEach(function (m) {
      html += '<div class="cycle-card good">' +
        '<div class="cycle-header">' +
          '<div class="cycle-age" style="font-size:1.1rem;min-width:50px;">' + m.month + '월</div>' +
        '</div>' +
        '<div class="cycle-body">' +
          '<p class="cycle-description">' + m.description + '</p>' +
        '</div>' +
      '</div>';
    });
    html += '</div></div>';

    // 조언
    html += '<div class="advice-section"><h3>올해의 조언</h3><p>' + f.advice + '</p></div>';

    return html;
  }

  function buildSajuContent(saju) {
    var interp = saju.interpretation;
    var html = '';

    // 사주 테이블
    html += '<div class="section-card">' +
      '<h3>사주 원국</h3>' +
      '<div class="saju-table"><table>' +
      '<thead><tr><th>시주(時柱)</th><th>일주(日柱)</th><th>월주(月柱)</th><th>년주(年柱)</th></tr></thead>' +
      '<tbody>' +
      '<tr class="cheongan-row">' +
        pillarTd(saju.timePillar, '천간') +
        pillarTd(saju.dayPillar, '천간') +
        pillarTd(saju.monthPillar, '천간') +
        pillarTd(saju.yearPillar, '천간') +
      '</tr>' +
      '<tr class="jiji-row">' +
        pillarTd(saju.timePillar, '지지') +
        pillarTd(saju.dayPillar, '지지') +
        pillarTd(saju.monthPillar, '지지') +
        pillarTd(saju.yearPillar, '지지') +
      '</tr>' +
      '<tr class="oheng-row">' +
        '<td>' + saju.timePillar.오행 + '</td>' +
        '<td>' + saju.dayPillar.오행 + '</td>' +
        '<td>' + saju.monthPillar.오행 + '</td>' +
        '<td>' + saju.yearPillar.오행 + '</td>' +
      '</tr>' +
      '</tbody></table></div>' +
      '</div>';

    // 오행 분포 + 신강신약
    var fe = interp.fiveElements;
    var tf = interp.totalFortune;
    var maxEl = Math.max(fe.wood, fe.fire, fe.earth, fe.metal, fe.water, 1);

    html += '<div class="section-card">' +
      '<h3>오행 분포</h3>' +
      '<div class="chart-container">' +
        makeBar('wood', '목(木)', fe.wood, maxEl) +
        makeBar('fire', '화(火)', fe.fire, maxEl) +
        makeBar('earth', '토(土)', fe.earth, maxEl) +
        makeBar('metal', '금(金)', fe.metal, maxEl) +
        makeBar('water', '수(水)', fe.water, maxEl) +
      '</div>' +
      '<p class="balance-text">' + fe.balance + '</p>';

    // 신강신약 게이지
    var gaugeColor = tf.destinyNumber >= 50
      ? 'linear-gradient(90deg, #ff8c00, #ffd700)'
      : 'linear-gradient(90deg, #1E90FF, #00BFFF)';
    html += '<div class="destiny-gauge">' +
      '<div class="gauge-labels"><span>신약</span><span class="destiny-type">' + tf.destinyType + '</span><span>신강</span></div>' +
      '<div class="gauge-bar"><div class="gauge-fill" style="width:' + tf.destinyNumber + '%; background:' + gaugeColor + '"></div></div>' +
      '<div class="gauge-score">' + tf.destinyNumber + '점</div>' +
    '</div>' +
    '<div class="destiny-info">' +
      '<div class="destiny-item yongshin"><h4>용신(用神)</h4><p>' + tf.coreElement + '</p></div>' +
      '<div class="destiny-item gishin"><h4>기신(忌神)</h4><p>' + tf.avoidElement + '</p></div>' +
    '</div>' +
    '</div>';

    // 일간 분석
    var dm = interp.dayMaster;
    html += '<div class="section-card">' +
      '<h3>일간(日干) 분석 - ' + dm.hanja + ' (' + dm.name + ')</h3>' +
      '<div class="day-master-info">' +
        '<div class="personality-box"><ul>' + dm.personality.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>' +
        '<div class="traits-box">' +
          '<div class="strengths"><h5>장점</h5><div class="trait-tags">' + dm.strengths.map(function (s) { return '<span>' + s + '</span>'; }).join('') + '</div></div>' +
          '<div class="weaknesses"><h5>단점</h5><div class="trait-tags">' + dm.weaknesses.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div></div>' +
        '</div>' +
      '</div>' +
    '</div>';

    // 종합 풀이
    html += '<div class="section-card">' +
      '<h3>종합 풀이</h3>' +
      '<div class="overall-content">' + interp.overall.map(function (t) { return '<p>' + t + '</p>'; }).join('') + '</div>' +
    '</div>';

    // 대운 풀이
    if (interp.majorCycles && interp.majorCycles.length > 0) {
      html += '<div class="section-card">' +
        '<h3>대운(大運) 풀이</h3>' +
        '<p class="section-desc">10년 단위로 변화하는 인생의 큰 흐름입니다.</p>' +
        '<div class="cycles-timeline">';
      interp.majorCycles.forEach(function (cycle) {
        var rc = getCycleRatingClass(cycle.rating);
        html += '<div class="cycle-card ' + rc + '">' +
          '<div class="cycle-header">' +
            '<div class="cycle-age">' + cycle.startAge + '~' + cycle.endAge + '세</div>' +
            '<div class="cycle-pillar"><span class="pillar-cheongan">' + cycle.pillar.천간한자 + '</span><span class="pillar-jiji">' + cycle.pillar.지지한자 + '</span></div>' +
            '<div class="cycle-pillar-kr">' + cycle.pillar.천간 + cycle.pillar.지지 + '</div>' +
            '<div class="cycle-rating rating-' + rc + '">' + cycle.rating + '</div>' +
          '</div>' +
          '<div class="cycle-body">' +
            '<div class="cycle-description"><p>' + cycle.description + '</p></div>' +
            '<div class="cycle-details">' +
              '<div class="cycle-detail"><h5>직업/재물운</h5><p>' + cycle.career + '</p></div>' +
              '<div class="cycle-detail"><h5>대인관계운</h5><p>' + cycle.relationship + '</p></div>' +
              '<div class="cycle-detail"><h5>건강운</h5><p>' + cycle.health + '</p></div>' +
            '</div>' +
          '</div>' +
        '</div>';
      });
      html += '</div></div>';
    }

    // 총운
    html += '<div class="section-card">' +
      '<h3>총운(總運)</h3>' +
      '<div class="fortune-summary"><p>' + tf.summary + '</p></div>' +
      '<div class="fortune-detail-grid">' +
        fortuneCard('인생 흐름', tf.lifePath) +
        fortuneCard('최고 운세 시기', tf.peakPeriods) +
        fortuneCard('주의 시기', tf.cautionPeriods) +
        fortuneCard('재물운', tf.wealth) +
        fortuneCard('연애/결혼운', tf.love) +
        fortuneCard('사업/직업운', tf.careerPath) +
        fortuneCard('가정운', tf.familyFortune) +
      '</div>' +
    '</div>';

    // 운세 카드
    html += '<div class="fortune-grid">' +
      '<div class="fortune-card career"><h4>적성 및 직업</h4><p>' + interp.career + '</p></div>' +
      '<div class="fortune-card relationship"><h4>대인관계</h4><p>' + interp.relationship + '</p></div>' +
      '<div class="fortune-card health"><h4>건강</h4><p>' + interp.health + '</p></div>' +
      '<div class="fortune-card advice"><h4>조언</h4><p>' + interp.advice + '</p></div>' +
    '</div>';

    return html;
  }

  function pillarTd(pillar, type) {
    return '<td>' + pillar[type] + '<br><small>' + pillar[type + '한자'] + '</small></td>';
  }

  function fortuneCard(title, text) {
    return '<div class="fortune-detail-card"><h4>' + title + '</h4><p>' + (text || '') + '</p></div>';
  }

  function getCycleRatingClass(rating) {
    switch (rating) {
      case '대길': return 'great';
      case '길': return 'good';
      case '보통': return 'normal';
      case '흉': return 'bad';
      case '대흉': return 'terrible';
      default: return 'normal';
    }
  }

  // ===== 알림 목록 뷰 =====
  function loadNotificationsView() {
    if (!currentUser) {
      navigateTo('/');
      return;
    }

    $.get('/api/notifications', function (notifications) {
      var list = $('#notifList');
      list.empty();

      if (notifications.length === 0) {
        $('#noNotifMsg').show();
        return;
      }

      $('#noNotifMsg').hide();

      notifications.forEach(function (n) {
        var iconClass = 'received';
        var iconEmoji = '💌';
        if (n.type === 'date_request_accepted') { iconClass = 'accepted'; iconEmoji = '💚'; }
        else if (n.type === 'date_request_rejected') { iconClass = 'rejected'; iconEmoji = '💔'; }

        var unreadClass = n.isRead ? '' : ' unread';
        var timeStr = formatTime(n.createdAt);

        var actionsHtml = '';
        if (n.type === 'date_request_received' && !n.responded) {
          actionsHtml = '<div class="notif-actions">' +
            '<button class="btn-accept" data-request-id="' + n.dateRequestId + '">수락</button>' +
            '<button class="btn-reject" data-request-id="' + n.dateRequestId + '">거절</button>' +
          '</div>';
        }

        var item = '<div class="notif-item' + unreadClass + '" data-id="' + n.id + '">' +
          '<div class="notif-icon ' + iconClass + '">' + iconEmoji + '</div>' +
          '<div class="notif-content">' +
            '<div class="notif-text">' + escapeHtml(n.message) + '</div>' +
            '<div class="notif-date">' + timeStr + '</div>' +
          '</div>' +
          actionsHtml +
        '</div>';

        list.append(item);
      });

      updateNotifBadge();
    });
  }

  function formatTime(dateStr) {
    var d = new Date(dateStr);
    var now = new Date();
    var diff = Math.floor((now - d) / 1000);

    if (diff < 60) return '방금 전';
    if (diff < 3600) return Math.floor(diff / 60) + '분 전';
    if (diff < 86400) return Math.floor(diff / 3600) + '시간 전';
    if (diff < 604800) return Math.floor(diff / 86400) + '일 전';

    return d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate();
  }

  // 모두 읽음 버튼
  $('#markAllReadBtn').on('click', function () {
    $.ajax({
      url: '/api/notifications/read-all',
      method: 'PATCH',
      success: function () {
        $('.notif-item').removeClass('unread');
        updateNotifBadge();
      }
    });
  });

  // 알림 클릭 → 읽음 처리
  $(document).on('click', '.notif-item', function (e) {
    if ($(e.target).closest('.btn-accept, .btn-reject').length) return;
    var id = $(this).data('id');
    var item = $(this);
    if (item.hasClass('unread')) {
      $.ajax({
        url: '/api/notifications/' + id + '/read',
        method: 'PATCH',
        success: function () {
          item.removeClass('unread');
          updateNotifBadge();
        }
      });
    }
  });

  // ===== 데이트 신청 수락/거절 (알림 목록에서) =====
  $(document).on('click', '.btn-accept', function () {
    var requestId = $(this).data('request-id');
    var btn = $(this);
    $.ajax({
      url: '/api/date-requests/' + requestId + '/respond',
      method: 'PATCH',
      contentType: 'application/json',
      data: JSON.stringify({ status: 'accepted' }),
      success: function () {
        btn.closest('.notif-actions').html('<span style="color:#20bf6b;font-weight:600;font-size:0.85rem;">수락됨</span>');
        updateNotifBadge();
      },
      error: function (xhr) {
        var msg = xhr.responseJSON && xhr.responseJSON.message ? xhr.responseJSON.message : '처리에 실패했습니다.';
        alert(msg);
      }
    });
  });

  $(document).on('click', '.btn-reject', function () {
    var requestId = $(this).data('request-id');
    var btn = $(this);
    $.ajax({
      url: '/api/date-requests/' + requestId + '/respond',
      method: 'PATCH',
      contentType: 'application/json',
      data: JSON.stringify({ status: 'rejected' }),
      success: function () {
        btn.closest('.notif-actions').html('<span style="color:#d63031;font-weight:600;font-size:0.85rem;">거절됨</span>');
        updateNotifBadge();
      },
      error: function (xhr) {
        var msg = xhr.responseJSON && xhr.responseJSON.message ? xhr.responseJSON.message : '처리에 실패했습니다.';
        alert(msg);
      }
    });
  });

  // ===== 데이트 신청 모달 =====
  $(document).on('click', '.btn-date-request', function () {
    if (!currentUser) {
      alert('로그인이 필요합니다.');
      return;
    }

    var receiverUserId = $(this).data('user-id');
    var receiverName = $(this).data('name');

    var modal = $('<div class="date-request-modal">' +
      '<div class="date-request-modal-content">' +
        '<h3>' + escapeHtml(receiverName) + '님에게 데이트 신청</h3>' +
        '<textarea id="dateRequestMsg" rows="3" placeholder="함께 하고 싶은 활동이나 메시지를 적어주세요 (선택)"></textarea>' +
        '<div class="modal-buttons">' +
          '<button class="btn btn-outline btn-sm" id="modalCancelBtn">취소</button>' +
          '<button class="btn btn-primary btn-sm" id="modalSendBtn" data-receiver-id="' + receiverUserId + '">신청하기</button>' +
        '</div>' +
      '</div>' +
    '</div>');

    $('body').append(modal);

    modal.on('click', function (e) {
      if ($(e.target).hasClass('date-request-modal')) {
        modal.remove();
      }
    });

    modal.find('#modalCancelBtn').on('click', function () {
      modal.remove();
    });

    modal.find('#modalSendBtn').on('click', function () {
      var receiverId = $(this).data('receiver-id');
      var message = modal.find('#dateRequestMsg').val().trim();

      $.ajax({
        url: '/api/date-requests',
        method: 'POST',
        contentType: 'application/json',
        data: JSON.stringify({ receiverId: receiverId, message: message || undefined }),
        success: function () {
          modal.remove();
          showToast({
            type: 'date_request_sent',
            message: receiverName + '님에게 데이트 신청을 보냈습니다!'
          });
        },
        error: function (xhr) {
          var msg = xhr.responseJSON && xhr.responseJSON.message ? xhr.responseJSON.message : '데이트 신청에 실패했습니다.';
          alert(msg);
        }
      });
    });
  });

  // ===== 유틸리티 =====
  function getRatingClass(rating) {
    switch (rating) {
      case '천생연분': return 'perfect';
      case '최고의 궁합': return 'great';
      case '좋은 인연': return 'good';
      case '보통 궁합': return 'normal';
      case '노력 필요': return 'effort';
      case '상극 관계': return 'bad';
      default: return 'normal';
    }
  }
});
