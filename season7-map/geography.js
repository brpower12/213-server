export const extent = { min: 1, max: 1599 };
export const center = { x: 804, y: 804 };
export const territoryCount = 20;
export const factions = {
  coral: { label: '1번 산호색', fill: '#d46b49', stripe: '#efa98d', edge: '#f7b39c' },
  yellow: { label: '2번 노란색', fill: '#b7a816', stripe: '#e7d965', edge: '#f2e68a' },
  violet: { label: '3번 보라색', fill: '#b564ba', stripe: '#df9be5', edge: '#edb3ee' },
  green: { label: '4번 녹색', fill: '#237f64', stripe: '#5bb297', edge: '#8bd4bc' },
  lime: { label: '연두색', fill: '#7caa2b', stripe: '#aad765', edge: '#c4e589' },
};

export const factionGuide = [
  { id: 'coral', number: 1, direction: '좌상단', animal: '익룡' },
  { id: 'yellow', number: 2, direction: '우상단', animal: '트리케라톱스' },
  { id: 'violet', number: 3, direction: '우하단', animal: '티라노사우루스' },
  { id: 'green', number: 4, direction: '좌하단', animal: '스테고사우루스' },
];

function atlasPoint([column, row]) {
  const width = extent.max - extent.min + 1;
  return { x: extent.min - .5 + width * column / territoryCount, y: extent.min - .5 + width * row / territoryCount };
}

// Schematic of the breakdown visible in the full-season overview.
export const provinceBands = [
  { type: 'outer', vertices: [[5, 6], [6, 5], [14, 5], [15, 6], [15, 14], [14, 15], [6, 15], [5, 14]] },
  { type: 'middle', vertices: [[6, 6], [14, 6], [14, 14], [6, 14]] },
  { type: 'inner', vertices: [[7, 7], [13, 7], [13, 13], [7, 13]] },
].map(({ type, vertices }) => ({ type, points: vertices.map(atlasPoint) }));

export const outerDivisions = [
  [[6, 15], [6, 20]],
  [[14, 15], [14, 20]],
  [[5, 14], [0, 14]],
  [[5, 6], [0, 6]],
  [[6, 5], [6, 0]],
  [[14, 5], [14, 0]],
  [[15, 6], [20, 6]],
  [[15, 14], [20, 14]],
].map((points) => points.map(atlasPoint));

export const compoundAreas = [[2, 2], [16, 2], [2, 16], [16, 16], [9, 9]].map(([x, y]) => [
  [x, y], [x + 2, y], [x + 2, y + 2], [x, y + 2],
].map(atlasPoint));

const gateRole = '구역 통행권과 크리스털 획득에 관련된 거점입니다.';
const gateCatalog = [
  { id: 'camp-pass-i', name: '진영 관문 I', kind: 'gate', description: gateRole },
  { id: 'dispute-pass', name: '분쟁 관문', kind: 'gate', description: `분쟁 구역으로 이어집니다. ${gateRole}` },
  { id: 'camp-pass-ii', name: '진영 관문 II', kind: 'gate', description: gateRole },
  { id: 'battle-pass', name: '격전 관문', kind: 'gate', description: `격전 구역으로 이어집니다. ${gateRole}` },
  { id: 'camp-pass-iii', name: '진영 관문 III', kind: 'gate', description: gateRole },
  { id: 'expedition-pass', name: '원정 관문', kind: 'gate', description: `원정 구역으로 이어집니다. ${gateRole}` },
  { id: 'forbidden-pass', name: '금지구역 관문', kind: 'gate', description: `통제 불능 지대 인근에 있습니다. ${gateRole}` },
];
export const gateOrder = gateCatalog.map(({ id }) => id);

export const facilityCatalog = [
  { id: 'ark-core', name: '방주 코어', kind: 'core', description: '시즌 후반의 최종 쟁탈 목표입니다.' },
  { id: 'camp-hq', name: '진영 본부', kind: 'facility', description: '진영 쟁탈전의 주요 점령 목표입니다.' },
  { id: 'camp-outpost', name: '진영 초소', kind: 'facility', description: '아군 진영 주둔지에 있는 Lv.1 초소입니다. 소속 진영의 첫 공격 대상입니다.' },
  ...gateCatalog,
  { id: 'turret', name: '포탑', kind: 'facility', description: '방주 코어 쟁탈전의 방어 시설입니다.' },
  { id: 'trade-post', name: '상회', kind: 'resource', description: '교역과 점령 혜택을 제공하는 시설입니다.' },
  { id: 'crystal-extractor', name: '이중 크리스털 추출지', kind: 'resource', description: '시즌 크리스털을 생산하는 점령 시설입니다.' },
  { id: 'iron-mine', name: '철광갱', kind: 'resource', description: '게임 지도 설명에 표시되는 자원 시설입니다.' },
  { id: 'power-plant', name: '버려진 전기공장', kind: 'resource', description: '게임 지도 설명에 표시되는 자원 시설입니다.' },
  { id: 'mint', name: '조폐장', kind: 'resource', description: '게임 지도 설명에 표시되는 자원 시설입니다.' },
  { id: 'lumberyard', name: '벌채장', kind: 'resource', description: '게임 지도 설명에 표시되는 자원 시설입니다.' },
  { id: 'greenhouse', name: '정화 온실', kind: 'resource', category: '쉘터 건설', description: '항독 포자를 생산하며 공룡 비늘로 업그레이드합니다.' },
  { id: 'antidote-lab', name: '항독 연구소', kind: 'facility', category: '쉘터 건설', description: '항독 포자로 업그레이드해 바이러스 저항력을 높입니다.' },
  { id: 'intel-center', name: '정보 센터', kind: 'facility', category: '쉘터 건설', description: '행군 속도를 높입니다. 건설 화면의 조건은 와치타워 Lv.30입니다.' },
  { id: 'ark-lab', name: '방주 연구소', kind: 'facility', category: '시즌 메뉴', description: '시즌 화면에서 확인한 메뉴입니다.' },
  { id: 'fossil-museum', name: '화석 박물관', kind: 'facility', category: '시즌 메뉴', description: '시즌 화면에서 확인한 메뉴입니다.' },
  { id: 'ryan-vault', name: '라이언의 비밀 창고', kind: 'facility', category: '시즌 메뉴', description: '시즌 화면에서 확인한 메뉴입니다.' },
];

function fromCatalog(id, facilityId, x, y, info = {}) {
  const { name, kind, description } = facilityCatalog.find((entry) => entry.id === facilityId);
  return { id, facilityId, name, kind, description, x, y, source: 'Atlantis 공개 지도', ...info };
}

const gameCard = '게임 시설 카드';
const gameCamera = '게임 화면의 카메라 좌표';
export const landmarks = [
  fromCatalog('ark', 'ark-core', 804, 804, { level: 7, major: true }),
  fromCatalog('hq-southwest', 'camp-hq', 242, 242, { level: 7, location: '남서', major: true }),
  fromCatalog('hq-southeast', 'camp-hq', 1362, 242, { level: 7, location: '남동', major: true }),
  fromCatalog('hq-northwest', 'camp-hq', 242, 1362, { level: 7, location: '북서', major: true }),
  fromCatalog('hq-northeast', 'camp-hq', 1362, 1362, { level: 7, location: '북동', major: true }),
  fromCatalog('faction-gate-i', 'camp-pass-i', 1399, 480, { source: gameCard }),
  fromCatalog('outpost-east', 'camp-outpost', 1399, 435, { level: 1, source: gameCard }),
  fromCatalog('outpost-southeast', 'camp-outpost', 1561, 201, { level: 1, source: gameCard }),
  fromCatalog('crystals', 'crystal-extractor', 1519, 399, { level: 1, source: gameCard }),
  fromCatalog('trade-post', 'trade-post', 1081, 521, { level: 3, source: gameCard }),
  fromCatalog('trade-post-west', 'trade-post', 201, 601, { level: 2 }),
  fromCatalog('outpost-northwest', 'camp-outpost', 40, 1562, { location: '북서' }),
  fromCatalog('outpost-northeast', 'camp-outpost', 1562, 1562, { location: '북동' }),
  fromCatalog('outpost-southwest', 'camp-outpost', 40, 40, { location: '남서' }),
  fromCatalog('expedition-west', 'expedition-pass', 522, 882, { level: 6 }),
  fromCatalog('expedition-south', 'expedition-pass', 722, 522, { level: 6 }),
  fromCatalog('restricted-northeast', 'forbidden-pass', 1041, 1001, { level: 7 }),
  fromCatalog('dispute-vicinity', 'dispute-pass', 1398, 800, { approximate: true, major: true, source: gameCamera }),
  fromCatalog('battle-vicinity', 'battle-pass', 801, 193, { approximate: true, major: true, source: gameCamera }),
  fromCatalog('expedition-vicinity', 'expedition-pass', 1080, 724, { approximate: true, source: gameCamera }),
  fromCatalog('restricted-vicinity', 'forbidden-pass', 1000, 560, { approximate: true, source: gameCamera }),
];
