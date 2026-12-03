/* AF · API client — anon 키 + 자체 토큰. 비밀 키는 이 파일에 없다. */
(function () {
  'use strict';
  const C = window.AFCONF;

  class AFError extends Error {
    constructor(code, message, status, data) {
      super(message || code || 'error');
      this.code = code || 'error';
      this.status = status || 0;
      this.data = data || {};
    }
  }
  window.AFError = AFError;

  const ERR_TEXT = {
    invalid_credentials: '아이디 또는 비밀번호가 맞지 않습니다.',
    invalid_token: '접속 정보가 만료되었습니다. 다시 로그인해 주세요.',
    duplicate_username: '이미 사용 중인 아이디입니다.',
    bad_username: '아이디는 영문·숫자·._- 3~20자로 입력해 주세요.',
    bad_password: '비밀번호는 4자 이상이어야 합니다.',
    bad_nickname: '닉네임은 1~12자로 입력해 주세요.',
    bad_appearance: '외형 값이 범위를 벗어났습니다.',
    cooldown: '아직 휴식 시간입니다.',
    daily_limit: '오늘 활동 횟수를 모두 썼습니다.',
    insufficient_credits: '자금이 부족합니다.',
    already_owned: '이미 보유한 아이템입니다.',
    already_claimed: '이미 보상받은 임무입니다.',
    rank_locked: '계급이 부족해 사용할 수 없습니다.',
    not_owned: '아직 보유하지 않은 아이템입니다.',
    wrong_slot: '이 자리에 놓을 수 없는 아이템입니다.',
    bad_slot: '배치할 수 없는 자리입니다.',
    use_admin_api: '지휘관 계정은 지휘관 화면에서만 접속할 수 있습니다.',
    invalid_key: '지휘관 키 또는 계정 정보가 맞지 않습니다.',
    timeout: '서버 응답이 늦어지고 있습니다. 잠시 후 다시 시도해 주세요.',
    network: '연결이 끊겼습니다. 인터넷 상태를 확인해 주세요.',
  };

  function friendly(code, fallback) {
    return ERR_TEXT[code] || fallback || '요청을 처리하지 못했습니다.';
  }
  window.afFriendly = friendly;

  async function request(url, { method = 'POST', body, token, headers = {} } = {}) {
    const h = { apikey: C.ANON_KEY, 'content-type': 'application/json', ...headers };
    if (token) h.authorization = 'Bearer ' + token;
    let res;
    try {
      res = await fetch(url, {
        method,
        headers: h,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (e) {
      throw new AFError('network', ERR_TEXT.network, 0, {});
    }
    let data = null;
    const text = await res.text().catch(() => '');
    if (text) { try { data = JSON.parse(text); } catch (e) { data = { raw: text }; } }
    if (!res.ok || (data && data.ok === false) || (data && data.error)) {
      const code = (data && (data.error || data.code)) || 'http_' + res.status;
      throw new AFError(code, (data && data.message) || friendly(code), res.status, data || {});
    }
    return data || {};
  }

  window.AF = {
    token: null,

    game(path, body, token) {
      return request(`${C.GAME_API}/${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        body, token: token === undefined ? this.token : token,
      });
    },
    admin(path, body, cmdToken) {
      return request(`${C.ADMIN_API}/${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        body,
        headers: cmdToken ? { 'x-commander-token': cmdToken } : {},
        token: null,
      });
    },
  };
})();
