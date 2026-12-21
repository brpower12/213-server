// Served in place of the CDN client, exclusively inside a Playwright context.
// No network transport, user record, password or session token is needed.
(() => {
  const tables = {
    servers: [{ id: 1, name: '213' }],
    alliances: [{ id: 7, server_id: 1, name: 'NXT' }],
    factions: [], faction_servers: [], submissions: [], participation_polls: [],
  };
  const profile = { role: 'admin', admin_name: localStorage.getItem('editorName'), device_status: 'approved', perms: '*' };
  const workspace = { id: 700, season_key: 'season7', server_name: '213', alliance_name: 'NXT', role: 'manage' };

  function unexpected(method) {
    console.error('Unexpected offline backend call', method);
    throw new Error(method);
  }

  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: { user: { id: 'test-only' } } } }) },
    from(table) {
      if (!Object.hasOwn(tables, table)) unexpected(table);
      const data = tables[table];
      const chain = {
        select: () => chain, order: () => chain, eq: () => chain, in: () => chain,
        range: (first, last) => ({ data: data.slice(first, last + 1), error: null }),
        data, count: data.length, error: null,
      };
      return chain;
    },
    async rpc(name, args) {
      const ok = data => ({ data, error: null });
      switch (name) {
        case 'get_editor_profile': return ok(profile);
        case 'admin_list_editors_v2':
          return args.p_actor === '부앙' && args.p_pin === 'offline-only' && args.p_device_id
            ? ok([{name:'부앙',role:'admin'}]) : {data:null,error:{message:'wrong_pin'}};
        case 'touch_device_v2': return ok(true);
        case 'get_tactical_workspaces_v2':
          return ok({ workspaces: args.p_season_key === 'season7' ? [workspace] : [], watermark_min: 2 });
        case 'get_tactical_shared_projects_v325':
        case 'list_tactical_shared_projects_v325':
        case 'get_tactical_workspace_versions_v2': return ok([]);
        case 'get_tactical_workspace_bundle_v2':
          return ok({ workspace, role: workspace.role, watermark_min: 2, personal_draft: null,
            shared_default: { scenario: '검증용 공용지도', cells: {
              '9,9': { poi: 'supreme', lvl: 7, size: 1 },
            }, territory: {}, arrows: [], walls: {}, worldLabels: [], tacticalMaps: {} },
            shared_updated_at: '2026-01-01T00:00:00Z', shared_updated_by: '지도테스트' });
        default: return unexpected(name);
      }
    },
  }) };
})();
