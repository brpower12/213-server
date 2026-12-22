(function () {
  'use strict';

  const SERVER = '213';
  const ALLIANCES = new Set(['NXT', 'AST']);
  const SEASON = 'season7';
  const ROLES = ['view', 'edit', 'manage'];
  const SCOPE_IDS = ['server_id', 'alliance_id'];
  const MAX_STATE_BYTES = 2 * 1024 * 1024;
  const encoder = new TextEncoder();
  const MESSAGES = {
    auth: '승인된 기기와 공유 작업공간 권한을 확인해 주세요.',
    stale: '접속 사용자 또는 작업공간이 바뀌었습니다. 공유 작업본을 다시 열어 주세요.',
    unavailable: '시즌 7 공유 작업공간에 연결할 수 없습니다.',
    malformed: '공유 작업본 응답을 확인할 수 없습니다.',
    invalid: '공유할 지도와 작업본 정보를 확인해 주세요.',
    not_found: '공유 작업본을 찾을 수 없습니다.',
    conflict: '다른 운영진이 먼저 저장했습니다. 최신 작업본을 다시 열어 주세요.',
    timeout: '공유 작업공간에서 응답이 지연되고 있습니다.'
  };

  function failure(code, outcomeUnknown = false) {
    const error = new Error(outcomeUnknown
      ? '서버에 저장되었는지 확인하지 못했습니다. 공유 목록에서 먼저 확인하세요.'
      : MESSAGES[code]);
    error.code = code;
    error.outcomeUnknown = outcomeUnknown;
    return error;
  }

  function plain(value) {
    if (!value || typeof value !== 'object') return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  function positive(value) {
    const number = typeof value === 'string' && /^[1-9][0-9]*$/.test(value) ? Number(value) : value;
    return Number.isSafeInteger(number) && number > 0 ? number : null;
  }

  function titleFor(value) {
    const name = typeof value === 'string' ? value.trim().replace(/\s+/gu, ' ') : '';
    return Array.from(name || '공유 작업본').slice(0, 40).join('');
  }

  function snapshot(value, code) {
    if (!plain(value) || !plain(value.cells)) throw failure(code);
    let raw;
    try {
      raw = JSON.stringify(value);
    } catch {
      throw failure(code);
    }
    if (typeof raw !== 'string' || encoder.encode(raw).byteLength > MAX_STATE_BYTES) throw failure(code);
    const parsed = JSON.parse(raw);
    if (!plain(parsed) || !plain(parsed.cells)) throw failure(code);
    return parsed;
  }

  function decode(data) {
    if (typeof data !== 'string') return data;
    try {
      return JSON.parse(data);
    } catch {
      return data;
    }
  }

  function rpcError(error) {
    const message = typeof error === 'string' ? error : [error?.code, error?.message, error?.details].join(' ');
    if (/shared_(?:project|default)_conflict/i.test(message)) return 'conflict';
    if (/42501|PGRST30[12]|\b40[13]\b|forbidden|unauthorized|permission denied|not[_ -]?(allowed|approved|authorized|staff|manageable)|no[_ -]access/i.test(message)) return 'auth';
    if (/timed?\s*out|timeout|AbortError/i.test(message) || error?.name === 'AbortError') return 'timeout';
    return 'unavailable';
  }

  const matchesServer = value => (typeof value === 'string' || typeof value === 'number') &&
    String(value).trim().replace(/^#/, '') === SERVER;
  const allianceKey = value => typeof value === 'string' ? value.normalize('NFKC').trim().toUpperCase() : '';
  const sameActor = (a, b) => a?.name === b.name && a?.device === b.device;

  function matchOptional(record, key, match, code = 'malformed') {
    if (record[key] != null && !match(record[key])) throw failure(code);
  }

  function checkWorkspaceScope(record, scope) {
    matchOptional(record, 'id', value => positive(value) === scope.id);
    matchOptional(record, 'workspace_id', value => positive(value) === scope.id);
    matchOptional(record, 'season_key', value => value === SEASON);
    matchOptional(record, 'server_name', matchesServer);
    matchOptional(record, 'alliance_name', value => allianceKey(value) === scope.alliance_name);
    for (const key of SCOPE_IDS) {
      matchOptional(record, key, value => positive(value) &&
        (scope[key] == null || positive(value) === positive(scope[key])));
    }
  }

  function bundleRole(bundle, scope) {
    if (bundle == null) throw failure('auth');
    if (!plain(bundle) || (bundle.workspace != null && !plain(bundle.workspace))) throw failure('malformed');
    const details = bundle.workspace || {};
    for (const record of [bundle, details]) {
      checkWorkspaceScope(record, scope);
      matchOptional(record, 'role', value => ROLES.includes(value), 'auth');
    }
    for (const key of SCOPE_IDS) {
      matchOptional(bundle, key, value => details[key] == null || positive(value) === positive(details[key]));
    }
    if (bundle.role != null && details.role != null && bundle.role !== details.role) throw failure('malformed');
    const role = bundle.role ?? details.role ?? scope.role;
    if (!ROLES.includes(role) || bundle.active === false || bundle.is_active === false ||
        details.active === false || details.is_active === false) throw failure('auth');
    return role;
  }

  function canonical(value) {
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    if (plain(value)) {
      return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
    }
    return JSON.stringify(value);
  }

  function baseResult(state, updatedAt, updatedBy) {
    return Object.freeze({state, updatedAt: typeof updatedAt === 'string' && Number.isFinite(Date.parse(updatedAt)) ? updatedAt : null,
      updatedBy: typeof updatedBy === 'string' && updatedBy.trim() ? updatedBy : null});
  }

  function projectFields(data, workspace, options = {}) {
    const {expectedId, revisionRequired = false, writing = false} = options;
    if (!plain(data)) throw failure('malformed', writing);
    const id = positive(data.id ?? expectedId);
    const revision = data.revision == null ? null : positive(data.revision);
    if (!id || (expectedId && id !== expectedId) || (data.revision != null && !revision) ||
        (revisionRequired && !revision) ||
        (data.workspace_id != null && positive(data.workspace_id) !== workspace.id) ||
        (data.server_name != null && !matchesServer(data.server_name)) ||
        (data.alliance_name != null && allianceKey(data.alliance_name) !== workspace.alliance_name) ||
        (data.season_key != null && data.season_key !== SEASON)) {
      throw failure('malformed', writing);
    }
    const result = {id, title: titleFor(data.title), revision};
    for (const key of ['created_at', 'created_by', 'updated_at', 'updated_by']) {
      if (typeof data[key] === 'string') result[key] = data[key];
    }
    return result;
  }

  function create({identity, rpc}) {
    const projects = new WeakMap();
    const verified = new Map();
    const discoveries = new Map();
    const workspaceScopes = new Map();
    const basePublishers = new Set();

    function credentials() {
      const actor = identity();
      if (typeof actor?.name !== 'string' || !actor.name.trim() ||
          typeof actor?.device !== 'string' || !actor.device.trim()) throw failure('auth');
      return {name: actor.name, device: actor.device};
    }

    function assertCurrent(actor, writing = false, workspace = null) {
      if (!sameActor(identity(), actor) ||
          (workspace && verified.get(workspace.alliance_name)?.workspace !== workspace)) {
        throw failure('stale', writing);
      }
    }

    async function request(actor, method, params, {writing = false, workspace = null} = {}) {
      assertCurrent(actor, false, workspace);
      let response;
      try {
        response = await rpc(method, {p_name: actor.name, p_device_id: actor.device, ...params});
      } catch (error) {
        assertCurrent(actor, writing, workspace);
        const code = rpcError(error);
        throw failure(code, writing && (code === 'timeout' || code === 'unavailable'));
      }
      assertCurrent(actor, writing, workspace);
      if (!plain(response)) throw failure('malformed', writing);
      if (response.__timeout === true) throw failure('timeout', writing);
      if (response.error) {
        const code = rpcError(response.error);
        const message = typeof response.error === 'string' ? response.error : response.error.message || '';
        throw failure(code, writing && (code === 'timeout' ||
          /failed to fetch|network error|connection (?:lost|closed)|gateway/i.test(message)));
      }
      const data = decode(response.data);
      const reportedError = typeof data === 'string' ? data : data?.error || (data?.ok === false ? data.code : null);
      if (reportedError) {
        const code = rpcError(reportedError);
        if (code !== 'unavailable') throw failure(code, writing && code === 'timeout');
        if (data?.error || data?.ok === false) throw failure(code);
      }
      return data;
    }

    function scopedActor(workspace, writing = false) {
      const proof = verified.get(workspace?.alliance_name);
      if (!proof || proof.workspace !== workspace) throw failure('stale');
      const {actor} = proof;
      assertCurrent(actor, false, workspace);
      if (writing && !workspace.canEdit) throw failure('auth');
      return actor;
    }

    function remember(actor, workspace, project) {
      const result = Object.freeze(project);
      projects.set(result, {actor, workspaceId: workspace.id, alliance: workspace.alliance_name});
      return result;
    }

    function rejectScopeConflict(workspaceId) {
      workspaceScopes.set(workspaceId, null);
      for (const [alliance, {workspace}] of verified) {
        if (workspace.id === workspaceId) verified.delete(alliance);
      }
      throw failure('malformed');
    }

    async function findWorkspace(requestedAlliance, onlyIfSole) {
      const alliance = allianceKey(requestedAlliance);
      if (!ALLIANCES.has(alliance)) throw failure('invalid');
      const discovery = Symbol(alliance);
      discoveries.set(alliance, discovery);
      verified.delete(alliance);
      const actor = credentials();
      const assertDiscovery = () => {
        assertCurrent(actor);
        if (discoveries.get(alliance) !== discovery) throw failure('stale');
      };
      const getWorkspaces = async season => {
        assertDiscovery();
        const data = await request(actor, 'get_tactical_workspaces_v2', {p_season_key: season});
        assertDiscovery();
        if (!plain(data) || !Array.isArray(data.workspaces) ||
            data.workspaces.some(row => !plain(row) || !positive(row.id))) {
          throw failure('malformed');
        }
        matchOptional(data, 'season_key', key => key === season);
        return data.workspaces;
      };
      const rows = await getWorkspaces(SEASON);
      const available = rows.filter(row => matchesServer(row.server_name) && row.active !== false &&
        row.is_active !== false && (row.season_key == null || row.season_key === SEASON) &&
        ALLIANCES.has(allianceKey(row.alliance_name)));
      if (onlyIfSole && available.some(row => allianceKey(row.alliance_name) !== alliance)) return null;
      const matches = rows.filter(row => matchesServer(row.server_name) && allianceKey(row.alliance_name) === alliance);
      if (!matches.length) return null;
      if (matches.length !== 1) throw failure('malformed');
      const candidate = matches[0];
      const id = positive(candidate.id);
      if (rows.some(row => row !== candidate && positive(row.id) === id)) rejectScopeConflict(id);
      const knownAlliance = workspaceScopes.get(id);
      if (knownAlliance !== undefined && knownAlliance !== alliance) rejectScopeConflict(id);
      workspaceScopes.set(id, alliance);
      if (candidate.is_active === false || candidate.active === false) throw failure('unavailable');
      for (const key of SCOPE_IDS) matchOptional(candidate, key, positive);
      if (candidate.season_key == null) {
        if ((await getWorkspaces('season6')).some(row => positive(row.id) === id)) throw failure('unavailable');
      } else if (candidate.season_key !== SEASON) {
        throw failure('unavailable');
      }

      const bundle = await request(actor, 'get_tactical_workspace_bundle_v2', {p_workspace_id: id});
      assertDiscovery();
      if (workspaceScopes.get(id) !== alliance) throw failure('malformed');
      const scope = {id, alliance_name: alliance, role: candidate.role,
        server_id: candidate.server_id, alliance_id: candidate.alliance_id};
      const role = bundleRole(bundle, scope);
      const workspace = Object.freeze({id, role, canEdit: role !== 'view',
        // Menu hint only. Both workspace roles are rechecked on publication.
        canPublishAst: alliance === 'NXT' && role === 'manage' && available.some(row =>
          allianceKey(row.alliance_name) === 'AST' && (row.role == null || row.role === 'manage')),
        server_name: SERVER, alliance_name: alliance, season_key: SEASON});
      scope.role = role;
      for (const key of SCOPE_IDS) scope[key] ??= bundle.workspace?.[key] ?? bundle[key];
      verified.set(alliance, {workspace, actor, scope});
      return {workspace, bundle};
    }

    async function discover(requestedAlliance = 'NXT') {
      return (await findWorkspace(requestedAlliance, false))?.workspace ?? null;
    }

    function baseFromBundle(bundle) {
      if (!Object.hasOwn(bundle, 'shared_default')) throw failure('malformed');
      if (bundle.shared_default === null) return null;
      return baseResult(snapshot(bundle.shared_default, 'malformed'), bundle.shared_updated_at, bundle.shared_updated_by);
    }

    async function openWorkspace(alliance, onlyIfSole = false) {
      const found = await findWorkspace(alliance, onlyIfSole);
      return found && {workspace: found.workspace, base: baseFromBundle(found.bundle)};
    }

    async function readBase(workspace) {
      const actor = scopedActor(workspace);
      const {scope} = verified.get(workspace.alliance_name);
      const bundle = await request(actor, 'get_tactical_workspace_bundle_v2', {p_workspace_id: workspace.id}, {workspace});
      if (bundleRole(bundle, scope) !== workspace.role) throw failure('stale');
      return baseFromBundle(bundle);
    }

    async function publishBase(workspace, state, expectedBase) {
      const actor = scopedActor(workspace, true);
      if (workspace.role !== 'manage') throw failure('auth');
      if (expectedBase !== null && !plain(expectedBase)) throw failure('invalid');
      const expected = expectedBase === null ? null : canonical(snapshot(expectedBase.state, 'invalid'));
      const next = snapshot(state, 'invalid');
      const nextContent = canonical(next);
      const {scope} = verified.get(workspace.alliance_name);
      if (basePublishers.has(workspace.id)) throw failure('conflict');
      basePublishers.add(workspace.id);
      try {
        const current = await readBase(workspace);
        const currentContent = current === null ? null : canonical(current.state);
        if (expected !== currentContent || (expectedBase?.updatedAt && current?.updatedAt && expectedBase.updatedAt !== current.updatedAt)) {
          throw failure('conflict');
        }
        if (currentContent === nextContent) return current;
        try {
          const data = await request(actor, 'publish_tactical_workspace_default_v2', {
            p_workspace_id: workspace.id, p_state: next
          }, {workspace, writing: true});
          if (!plain(data)) throw failure('malformed', true);
          try {
            checkWorkspaceScope(data, scope);
            if (data.workspace != null) {
              if (!plain(data.workspace)) throw failure('malformed');
              checkWorkspaceScope(data.workspace, scope);
            }
          }
          catch (_) { throw failure('malformed', true); }
          const saved = baseResult(next, data.updated_at, data.updated_by);
          if (!saved.updatedAt) throw failure('malformed', true);
          return saved;
        } catch (error) {
          if (!error.outcomeUnknown) throw error;
          try {
            const confirmed = await readBase(workspace);
            if (confirmed && canonical(confirmed.state) === nextContent) return confirmed;
          } catch (_) { /* The write outcome remains unknown. */ }
          throw error;
        }
      } finally {
        basePublishers.delete(workspace.id);
      }
    }

    async function list(workspace) {
      const actor = scopedActor(workspace);
      const data = await request(actor, 'get_tactical_shared_projects_v325',
        {p_workspace_id: workspace.id}, {workspace});
      if (!Array.isArray(data)) throw failure('malformed');
      const ids = new Set();
      return data.map(row => {
        const project = projectFields(row, workspace);
        if (ids.has(project.id)) throw failure('malformed');
        ids.add(project.id);
        return Object.freeze(project);
      });
    }

    async function open(workspace, projectId) {
      const actor = scopedActor(workspace);
      const id = positive(projectId);
      if (!id) throw failure('invalid');
      const data = await request(actor, 'get_tactical_shared_project_v325',
        {p_workspace_id: workspace.id, p_project_id: id}, {workspace});
      if (data == null) throw failure('not_found');
      const project = projectFields(data, workspace, {expectedId: id, revisionRequired: true});
      // A read response must identify the actual opened record before it can be edited.
      if (!positive(data.id)) throw failure('malformed');
      return remember(actor, workspace, {...project, state: snapshot(data.state, 'malformed')});
    }

    async function createProject(workspace, title, state) {
      const actor = scopedActor(workspace, true);
      const requestedTitle = titleFor(title);
      const data = await request(actor, 'create_tactical_shared_project_v325', {
        p_workspace_id: workspace.id, p_title: requestedTitle, p_state: snapshot(state, 'invalid')
      }, {workspace, writing: true});
      const project = projectFields(data, workspace, {writing: true});
      return {...project, title: titleFor(data.title ?? requestedTitle)};
    }

    async function saveProject(workspace, project, state) {
      const actor = scopedActor(workspace, true);
      const opened = projects.get(project);
      if (opened?.workspaceId !== workspace.id || opened.alliance !== workspace.alliance_name ||
          !sameActor(opened.actor, actor)) throw failure('stale');
      const {id, title, revision} = project;
      const next = snapshot(state, 'invalid');
      const data = await request(actor, 'save_tactical_shared_project_v325', {
        p_workspace_id: workspace.id, p_project_id: id,
        p_title: title, p_state: next, p_expected_revision: revision
      }, {workspace, writing: true});
      const saved = projectFields(data, workspace, {expectedId: id, revisionRequired: true, writing: true});
      if (saved.revision <= revision) throw failure('malformed', true);
      return remember(actor, workspace, {...project, ...saved, title: titleFor(data.title ?? title), state: next});
    }

    return Object.freeze({discover, openWorkspace, readBase, publishBase, list, open, createProject, saveProject});
  }

  window.Season7SharedApi = Object.freeze({create});
})();
