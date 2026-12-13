// 공간 둘러보기 · 공간별 모델과 계절, 시간, 산책을 한 뷰어에서 관리한다.
document.currentScript.start = function startTour(root, THREE, OrbitControls) {
  'use strict';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const INFO = {
    s1941: { t: 'STUDIO 1941', lo: '경기 수원', href: '#s1941',
      p: '서까래와 나무 기둥을 남겨 고친 1941년 한옥',
      rows: [['A동 · 메인홀', '20평 · 권장 20명 · 최대 23명'], ['B동 · 소모임홀', '8평 · 권장 10명 · 최대 12명'], ['전체 대여', '권장 30명 · 최대 35명'], ['야외 행사', '36~70명 사전 상담 · 겨울 제외'], ['A동 · 메인 테라스', '30평'], ['B동 · 느티나무 테라스', '30평']] },
    forest: { t: 'DADA FOREST', lo: '강원 평창', href: '#forest',
      p: '오대산 가까운 자작나무 숲속 작은 목조 건물 두 동',
      rows: [['A동 · 홀', '20평 · 최대 15명'], ['B동 · 홀', '15평 · 최대 10명'], ['주방 · 바 · 화장실', '7평'], ['전망대 · 바비큐', '4평']] },
    spaceon: { t: 'SPACE ON', lo: '강원 강릉 · 구도심', href: '#spaceon',
      p: '마당 쪽으로 실내를 넓힌 강릉 구도심 한옥',
      rows: [['구성', '실내 홀 · 중정 · 테라스'], ['용도', '모임 · 클래스 · 팝업 · 촬영 · 전시']] }
  };
  const PLOTS = { s1941: -54, forest: 0, spaceon: 54 };
  const ORDER = ['s1941', 'forest', 'spaceon'];
  // B동을 기준으로 석축, 구상나무, 흙길, 눈 위의 발자국과 산책 시점이 한 축을 공유한다.
  const arborX=-10.9, arborZ=-15, stoneLip=arborZ-2.22, birchLane=stoneLip-2.31;
  // 잔디와 A동 현관 상판을 0으로 두고, 현관과 돌계단은 같은 세 단을 오른다.
  const yardSteps=3, forecourtY=-yardSteps*.18, lawnEnd=9.73;
  const lanePoint=(u,y)=>[-12.1+u*Math.cos(.37)-birchLane*Math.sin(.37),y,1.6+u*Math.sin(.37)+birchLane*Math.cos(.37)];
  // 전경은 자유 회전, 근경은 벽 안쪽으로 들어가지 않도록 각 장소에서 시야를 잡는다.
  const VIEWS = {
    s1941: [
      ['전체', [-30, 35, 18], [-58, 1.5, -14], 39],
      ['테라스', [-56.7, 3.32, -6.9], [-58.15, 2.02, -17.6], 53, .48],
      ['느티나무', [-52.9, 3.3, 1.9], [-60.4, 1.9, -7.4], 55, .45],
      ['입구', [-72.3, 2.08, 26.35], [-69.75, 1.85, 11.1], 61, .12],
      ['주변', [-16, 48, 81], [-62, 3, 3], 45],
      ['배치', [-59, 103, 15], [-59, 1, -3], 51],
      ['농로', [-50.9, 2.39, 41.17], [-66.8, .41, 30.06], 58, .16]
    ],
    forest: [
      ['전체', [25, 42, -33], [-7, 1, -4], 35],
      ['연결 데크', [-1.45, 4.66, -11.4], [-3.56, 1.96, .8], 55, .55],
      ['자작나무 길', lanePoint(-14.1,.83), lanePoint(-24.5,.89), 60, .14],
      ['잔디마당', [-6.827, 2.3, -0.13], [-16.557, 1.5, -9.031], 61, .21],
      ['숲길 입구', lanePoint(8.2,1.68+forecourtY), lanePoint(-10,.89), 61, .16],
      ['배치', [-6.2,54,2.8], [-6.2,0,-8.5], 41],
      ['구상나무', [13.35,1.68+forecourtY,-11.48], [-3.52,2.17,-12.88], 60, .28],
      ['돌배나무', [3.34,3.9,-13.86], [-6.96,3.32,-3.91], 58, .22]
    ],
    spaceon: [
      ['전체', [89, 24.2, 12.3], [55, 1, -2.85], 40],
      ['중정', [59.09, 1.88, -1.52], [51.03, 1.62, -2.93], 64, .39],
      ['창가', [47.79, 1.43, -5.13], [50.56, 1.37, -8.61], 67, .095],
      ['대문', [61.58, 1.71, 5.43], [55.86, 1.59, -1.46], 61, .2],
      ['제방길', [62.52, 4.71, 11.37], [53.76, 3.45, -3.3], 48, .21],
      ['임영로', [71.01, 5.37, .02], [63.11, 3.64, -3.76], 53, .23],
      ['지붕', [75, 10.25, 3.15], [61.23, 3.31, -8.46], 42, .41],
      ['계단', [66, 11.3, 16.3], [70.55, 2.49, 6.6], 55, .32]
    ]
  };
  const chosen = { s1941: 0, forest: 0, spaceon: 0 };

  let renderer, scene, camera, controls, sun, hemi, started = false, visible = false, raf = 0, tween = null;
  const state = { place: 's1941', season: 'green', hour: 14, preset: 'day', photo: 0, f: { people: '', use: '', slot: '' } };
  // 계절별 대표 날짜와 지역별 근사 좌표
  const SEASON_DATE = { spring: [4, 15], green: [6, 21], autumn: [10, 24], snow: [12, 21] };
  const LOCATIONS = {s1941:[37.33,127.02], forest:[37.69,128.55], spaceon:[37.75,128.89]};
  // 모임 조건 비교용 사실 (구성표·이용 안내 기준)
  const SPEC = {
    s1941: { uses: ['워크숍', '수업·클래스', '소모임', '촬영', '공연'], slots: ['오전', '오후', '야간'],
      people: n => n <= 12 ? ['ok', 'B동 권장 10명 · 최대 12명, A동도 가능'] : n <= 23 ? ['ok', 'A동 권장 20명 · 최대 23명'] : n <= 35 ? ['ok', '전체 대여 권장 30명 · 최대 35명'] : n <= 70 ? ['maybe', '겨울을 제외한 야외 행사만 가능 · 두 동 전체 대여 · 사전 상담 후 별도 견적 · 실내만 이용 시 최대 35명'] : ['no', '야외 행사도 최대 70명'] },
    forest: { uses: ['워크숍', '사외 모임', '요가·명상', '소모임'], slots: ['오후', '야간'],
      people: n => n <= 15 ? ['ok', 'A동 홀 최대 15명'] : n <= 25 ? ['maybe', 'A·B동을 나눠 쓰면 25명, 문의 필요'] : ['no', '실내 홀은 최대 15명·10명'] },
    spaceon: { uses: ['전시·팝업', '공연', '수업·클래스', '워크숍', '촬영'], slots: null,
      people: () => ['maybe', '인원 정보가 아직 없어 문의 필요'] }
  };
  // 실제 사진 (계절·시간에 맞춰 보여 줌)
  // 전경과 근경 순서로 각 계절에 가까운 현장 사진을 묶는다.
  const PHOTOS = {
    s1941: {
      spring: [['space-hero-1941-spring','봄 마당'],['s1941-terrace-main-08','테라스'],['s1941-zelkova-01','느티나무'],['s1941-ext-1','봄꽃 핀 진입로']],
      green: [['space-hero-1941-spring', '봄 마당'], ['s1941-terrace-main-08', '메인 테라스'], ['s1941-zelkova-01', '느티나무 그늘'], ['s1941-ext-1','진입로']],
      autumn: [['s1941-autumn-yard-02', '가을 마당'], ['s1941-autumn-terrace-main-01', '메인 테라스'], ['s1941-autumn-yard-01', '느티나무 아래'], ['s1941-ext-3','가을 진입로']],
      snow: [['s1941-ext-4', '눈 오는 저녁'], ['s1941-terrace-4', '눈 덮인 테라스']],
      night: [['s1941-evening-ext-01', '저녁 마당'], ['s1941-evening-terrace-01', '테라스 조명'], ['s1941-evening-yard-01', '느티나무 아래']]
    },
    forest: {
      spring: [['pf-fo-spring','두 동 사이의 봄꽃'],['pf-fo-cherry','데크 앞 봄꽃'],['forest-birch-path-01','자작나무 길'], ['forest-deck-02','B동 앞 잔디마당'], ['forest-birch-pergola-06','돌축대 아래 숲길 입구'], ['forest-lawn-01','건물과 잔디마당, 목재 구조물']],
      green: [['pf-fo-summer', '두 동과 돌배나무'], ['pf-fo-top4', '데크와 난간'], ['forest-birch-path-01', '자작나무 길'], ['forest-deck-02','B동 앞 잔디마당'], ['forest-birch-pergola-06','돌축대 아래 숲길 입구'], ['forest-lawn-01','건물과 잔디마당, 목재 구조물']],
      autumn: [['forest-apricot-plaza-03', '돌배나무 광장'], ['forest-deck-04', '연결 데크'], ['forest-birch-path-02', '자작나무 길'], ['forest-deck-02','B동 앞 잔디마당'], ['forest-birch-pergola-06','돌축대 아래 숲길 입구'], ['forest-lawn-01','건물과 잔디마당, 목재 구조물']],
      snow: [['space-hero-forest-winter', '눈 덮인 두 동'], ['forest-bldg-4', '돌배나무와 데크'], ['forest-main', '자작나무 숲'], ['forest-deck-02','B동 앞 잔디마당'], ['forest-birch-pergola-06','돌축대 아래 숲길 입구'], ['forest-lawn-01','건물과 잔디마당, 목재 구조물']],
      night: [['forest-bldg-3', '저녁 진입로'], ['forest-birch-4', '난간 조명'], ['forest-birch-path-02', '자작나무 길'], ['forest-deck-02','B동 앞 잔디마당'], ['forest-birch-pergola-06','돌축대 아래 숲길 입구'], ['forest-lawn-01','건물과 잔디마당, 목재 구조물']]
    },
    spaceon: {
      day: [['spaceon-ext-5', '마당과 노란 건물'], ['spaceon-main', '중정'], ['spaceon-int-1', '창가'], ['spaceon-ext-4', '대문 쪽']],
      night: [['spaceon-ext-3', '저녁 마당'], ['spaceon-ext-2', '마당 조명'], ['spaceon-int-7','창가에서 본 실내']]
    }
  };

  const R = { flowers: [], ground: [], points: [], plots: [], glows: [] };

  // ---------- 재질 ----------
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, flatShading: true, ...o });
  const C = {
    soil: M('#8c7b66'), trunk: M('#6b5442'), birchTrunk: M('#ece8de'), conifer: M('#395a49'),
    snow: M('#f3f7ff', { flatShading:false, roughness: .98, side: THREE.DoubleSide }),
    white: M('#f1eee7'), deck: M('#8a5a3c'),
    timber: M('#b06a3a'), stone: M('#9a968d'), dark: M('#3b3833'),
    parasol: M('#e9e1cf'), city: M('#c2bdb4'), fence: M('#4a3f36'),
    poly: new THREE.MeshStandardMaterial({ color: '#e6f0f2', transparent: true, opacity: 0.38, roughness: 0.2, metalness: 0, side: THREE.DoubleSide }),
    lamp: new THREE.MeshStandardMaterial({ color: '#e9e3d6', roughness: 0.5, emissive: '#ffd089', emissiveIntensity: 0 })
  };
  Object.assign(C.soil, { name: 'soil' }); Object.assign(C.trunk, { name: 'trunk' }); Object.assign(C.birchTrunk, { name: 'trunk' });
  Object.assign(C.conifer, { name: 'leaf' }); Object.assign(C.snow, { name: 'snow' }); Object.assign(C.poly, { name: 'poly' });
  Object.assign(C.lamp, { name: 'lamp' });
  const SEASON = {
    grass: { spring: '#afaf7c', green: '#9ba574', autumn: '#b9a372', snow: '#f2f3f1' },
    path: { spring: '#b69e7d', green: '#c0ad8f', autumn: '#bf975e', snow: '#f4f4f1' },
    gravel: { spring: '#d6d1c9', green: '#d6d1c9', autumn: '#d3cbbd', snow: '#f0f1ef' },
    paving: { spring: '#c9c4ba', green: '#c9c4ba', autumn: '#c9c4ba', snow: '#e9eae8' },
    hill: { spring: '#859468', green: '#748560', autumn: '#9c7a45', snow: '#e8ebeb' },
  };
  // 난수 소비가 나무 위치나 고양이의 경로에 영향을 주지 않도록 질감은 따로 생성한다.
  let grainSeed = 7031;
  const grain = () => (grainSeed = grainSeed * 16807 % 2147483647) / 2147483647;
  function flecks(ctx, n, count, size) {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = grain() < .5 ? 'rgba(40,33,24,.21)' : 'rgba(255,255,248,.59)';
      ctx.fillRect(grain() * n, grain() * n, .8 + grain() * size, .75 + grain() * size * .72);
    }
  }
  const pebbles = canvasTex((ctx, n) => {
    ctx.fillStyle = '#e3e1de'; ctx.fillRect(0, 0, n, n);
    flecks(ctx, n, 5800, 3.5);
  }, 1, 1, 256);
  const turf = canvasTex((ctx, n) => {
    ctx.fillStyle = '#ededdb'; ctx.fillRect(0, 0, n, n);
    for (let i = 0; i < 150; i++) {
      const x = grain() * n, y = grain() * n, r = 7 + grain() * 45;
      const gr = ctx.createRadialGradient(x,y,0,x,y,r);
      gr.addColorStop(0, grain() < .5 ? '#55482c24' : '#fffffc52'); gr.addColorStop(1, '#fff0');
      ctx.fillStyle = gr; ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    flecks(ctx, n, 4300, 1.5);
  }, 1, 1, 256);
  // 녹은 곳에서 눈 아래의 젖은 자갈과 흙이 보인다. 눈 자체는 snowLayer가 그린다.
  Object.assign(SEASON, {
    trail: { spring:'#9c8568',green:'#a18e71',autumn:'#a67947',snow:'#806d59' },
    drive: { spring:'#cdc3ae',green:'#d2c9b9',autumn:'#c7b9a2',snow:'#a29b8d' },
    suwonWood: { spring:'#839a53',green:'#475f37',autumn:'#a76c32',snow:'#85928a' },
    suwonPine: { spring:'#49694a',green:'#395740',autumn:'#637448',snow:'#71847c' },
    thicket: { spring:'#acb584',green:'#99aa7d',autumn:'#bb905d',snow:'#bbc3c4' },
    firBank: { spring:'#91a281',green:'#819984',autumn:'#849077',snow:'#869997' },
    range: { spring:'#7c9571',green:'#587453',autumn:'#9b7957',snow:'#9ba7a8' },
    skyline: { spring:'#92a5a0',green:'#839d96',autumn:'#a49988',snow:'#b3bfc9' }
  });
  SEASON.path.snow='#8e7962';
  SEASON.gravel.snow='#a7a098';
  SEASON.grass.snow='#8e846c';
  const groundMat = kind => {
    const m = M(SEASON[kind].green, {map: kind === 'gravel' || kind === 'path' ? pebbles : kind === 'paving' ? null : turf});
    m.name = 'ground'; R.ground.push({ m, kind }); return m;
  };
  // 가로·세로가 다른 판에도 같은 크기의 자갈과 잔디 무늬.
  function terrainUV(geom, w, d, mat) {
    if (mat.name !== 'ground' || !mat.map) return;
    const size = mat.map === pebbles ? 3.4 : 8;
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / size, uv.getY(i) * d / size);
  }
  const shingles = canvasTex((ctx,n) => {
    const h = n/8, w = n/4;
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
      const x = (i + .5 * (j%2))*w, y = j*h;
      const tint = Math.floor(197 + grain()*55);
      ctx.fillStyle = 'rgb('+tint+','+tint+','+tint+')'; ctx.fillRect(x,y,w,h);
      ctx.fillStyle = '#211a185c'; ctx.fillRect(x,y,w,3); ctx.fillRect(x,y,2,h);
      ctx.fillStyle = '#fff2'; ctx.fillRect(x,y+3,w,2);
    }
    flecks(ctx, n, 3100, 1.4);
  }, .72, .78, 256);
  const contactMap = softTexture('rgba(31,24,16,.46)', 'rgba(31,24,16,0)');
  const contactMat = new THREE.MeshBasicMaterial({map:contactMap, transparent:true,depthWrite:false});
  function contact(parent,x,z,w,d,y=0) {
    const m = strip(parent,w,d,x,z,0,contactMat,y+.009);
    m.renderOrder = 1;
  }

  // 자갈의 입자 크기는 유지하고 길 가장자리에서만 흙과 잔디가 드러나게 한다.
  function gravelDrive(parent, points, x0, z0, kind, pitch, y, grade) {
    const mat=groundMat(kind), size=34;
    const mask=canvasTex((ctx,n)=>{
      ctx.fillStyle='#000'; ctx.fillRect(0,0,n,n);
      ctx.scale(n/size,n/size); ctx.translate(-x0,-z0);
      let path=points.map(([x,z])=>new THREE.Vector2(x,z));
      for (let pass=0;pass<3;pass++) {
        path=path.flatMap((p,i)=>{
          const q=path[(i+1)%path.length];
          return [p.clone().lerp(q,.21),p.clone().lerp(q,.79)];
        });
      }
      ctx.beginPath();
      for (let i=0;i<path.length;i++) {
        const p=path[i], q=path[(i+1)%path.length];
        const count=Math.ceil(p.distanceTo(q)/.16);
        for (let j=0;j<count;j++) {
          const {x,y:z}=p.clone().lerp(q,j/count);
          const u=x+.105*drift(x*1.7,z), v=z+.097*drift(z*2,x);
          if (!i && !j) ctx.moveTo(u,v); else ctx.lineTo(u,v);
        }
      }
      ctx.closePath(); ctx.lineJoin='round';
      ctx.strokeStyle='rgba(255,255,255,.22)';
      for (let i=1;i<=10;i++) { ctx.lineWidth=i*.098; ctx.stroke(); }
      ctx.fillStyle='#fff'; ctx.fill();
    },1,1,768);
    mask.wrapS=mask.wrapT=THREE.ClampToEdgeWrapping;
    mask.colorSpace=THREE.NoColorSpace;
    mat.map=pebbles.clone(); mat.map.repeat.set(size/pitch,size/pitch);
    mat.alphaMap=mask; mat.transparent=true; mat.depthWrite=false; mat.alphaTest=.02;
    const surface=new THREE.PlaneGeometry(size,size,grade?112:1,grade?112:1);
    if (grade) {
      const p=surface.attributes.position;
      for (let i=0;i<p.count;i++)
        p.setZ(i,grade(x0+size/2+p.getX(i),z0+size/2-p.getY(i)));
      surface.computeVertexNormals();
    }
    const yard=new THREE.Mesh(surface,mat);
    yard.rotation.x=-Math.PI/2; yard.position.set(x0+size/2,y,z0+size/2);
    yard.receiveShadow=true; parent.add(yard);
  }
  // IMG_4881과 연결 데크 사진의 자연석 경계. A동 뒤에서 B동 뒤로 물러난다.
  function rearToe(u) {
    return 7.2-3.5*THREE.MathUtils.smoothstep(u,5,15)+.22*Math.sin(.64*u);
  }
  // B동 긴 벽과 평행한 축대 안은 잔디마당, 바깥은 한 단 낮은 숲길이다.
  // 사진의 축대와 문틀 비례로 추정한 높이. 나무 뿌리와 눈, 발자국에도 같은 지면을 쓴다.
  // 제공된 항공사진의 B동 지붕 장변을 기준으로 문틀과 석축을 함께 맞춘다.
  function forestGrade(u,v) {
    const fade=THREE.MathUtils.smoothstep;
    // 마당과 문틀 바닥은 같은 높이에서 만나고 석축이 끝난 뒤부터 흙비탈로 이어진다.
    const shoulder=fade(-u,13.98,17.3);
    const bank=fade(stoneLip-v,-.18-3.52*shoulder,.47);
    const hollow=fade(v,birchLane-5.23,birchLane-2.32)*fade(u,-28.4,-24.72);
    // 주차장 쪽에서도 석축이 드러난다. 숲으로 갈수록 흙길만 조금 더 낮아진다.
    const trail=(-.89+(.89+forecourtY)*fade(u,-1.5,5.5))*bank*hollow;
    // A동 현관 끝과 돌배나무 마당은 한 평면이다. 연결 데크 밑과 주차장만 낮춘다.
    const apron=fade(u,lawnEnd+.02,lawnEnd+.38)*(1-fade(v,-13.95,-13.36));
    const link=fade(u,lawnEnd+.09,10.34)*fade(v,-8.62,-7.63);
    const grove=fade(u,-3.3,5.58)*(1-fade(v,-21.9,-19.7));
    const lower=Math.max(apron,link,grove,fade(u,11.38,11.86));
    const ground=Math.min(trail,forecourtY*lower);
    if (v<=-1) return ground;
    // 데크 뒤 자갈길은 완만하게 이어지고 돌 너머에서 약 4m 높이로 올라간다.
    const passage=THREE.MathUtils.lerp(ground,forecourtY*fade(u,6.7,12),fade(v,-1,.78));
    const d=v-rearToe(u);
    if (d<=0) return passage;
    const span=fade(u,-18,-11)*(1-fade(u,20,26));
    const rise=fade(d,0,5.5+.38*Math.sin(.47*u));
    const crest=4.02+.31*Math.cos(u*.39)+.21*drift(u*.3,v*.23)+.54*fade(d,5,11);
    return passage+span*rise*crest;
  }
  function forestLevel(x,z) {
    const c=Math.cos(.37), s=Math.sin(.37);
    return forestGrade((x+12.1)*c+(z-1.6)*s,(z-1.6)*c-(x+12.1)*s);
  }
  function forestBase(w,d,x,z) {
    const geo=new THREE.BoxGeometry(w,2,d,Math.ceil(w/.32),1,Math.ceil(d/.32));
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++) if(p.getY(i)>0) {
      p.setY(i,1+forestLevel(x+p.getX(i),z+p.getZ(i)));
    }
    geo.computeVertexNormals();
    return geo;
  }
  // 진입 마당에서 숲 끝까지 중심은 직선이고 가장자리의 흙과 풀잎만 섞인다.
  function forestTrail(parent) {
    const mat = groundMat('trail');
    mat.transparent = true; mat.depthWrite = false; mat.vertexColors = true;
    const pos=[], color=[], uv=[], faces=[], bands=[-1,-.81,-.56,-.23,.21,.59,.8,1];
    for (let i=0;i<=72;i++) {
      const t=i/72, x=-25.16+t*33.36;
      const halfWidth=1.57+.12*drift(x,0);
      for(let j=0;j<bands.length;j++) {
        const n=pos.length/3, f=bands[j], z=birchLane+f*halfWidth;
        const tint=1-.22*f*f+.063*drift(x*2,z);
        pos.push(x,forestGrade(x,z)+.014+.003*drift(x,z),z); uv.push(x*.47,z*.47);
        color.push(tint,tint,tint,(1-snowFade(Math.abs(f),.51,1))*snowFade(Math.min(t,1-t),0,.053));
        if(i && j) faces.push(n-9,n-8,n-1,n-1,n-8,n);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(color,4));
    geo.setIndex(faces); geo.computeVertexNormals();
    const trail=new THREE.Mesh(geo,mat); trail.receiveShadow=true; parent.add(trail);
  }
  // 방아다리로 너머와 자작나무 사이로 보이는 능선. 사진상 원근에 맞춘 근사 지형이다.
  function forestCanopy(parent) {
    // 원경에서도 둥근 활엽수의 잎 무리와 위로 좁아지는 침엽수의 가지가 구별된다.
    // 가까운 수목과 잎 텍스처를 공유하고 나무 한 그루에 큰 잎 무리 16장만 남긴다.
    function distantTree(fir) {
      const pile=leafPile();
      for (let i=0;i<16;i++) {
        const t=i/15, a=i*2.4;
        const span=fir ? .51-.39*t : .35+.15*Math.sin(Math.PI*t);
        const r=fir ? span*.68 : .39*Math.sin((.12+.86*t)*Math.PI);
        const h=fir ? .34+1.32*t : .42+.8*t;
        const center=radial(a,r,h+.08*Math.sin(a*4));
        const side=radial(a+1.57,span,.09*Math.sin(a));
        const up=radial(a,fir ? span*.95 : .15*Math.cos(a),fir ? .22+.14*t : .48);
        leafCard(pile,center,side,up,.94+.23*t+.1*Math.sin(i));
      }
      // 수원 산림은 거의 수직으로 내려다봐도 수관의 윗면이 보이게 한다.
      const sw=parent.userData.place==='s1941';
      if (sw && !fir) for (let i=0;i<6;i++) {
        const a=i*2.4;
        leafCard(pile,radial(a,.26,1.13+.082*Math.cos(a)),radial(a,.54,.11),radial(a+1.57,.47,.07),1);
      }
      const mat=foliageMaterial(groundMat(sw ? (fir?'suwonPine':'suwonWood') : fir?'firBank':'thicket'),fir?'needle':'leaf');
      return {geo:leafMesh(pile),mat};
    }
    const hardwood=distantTree(false), softwood=distantTree(true);
    function canopy(x,y,z,scale,phase) {
      for(let j=0;j<3;j++) {
        const a=phase+2.12*j;
        const {geo,mat}=Math.cos(phase*5+j*2)>.21 ? softwood : hardwood;
        const tree=new THREE.Mesh(geo,mat), trunk=new THREE.Mesh(TG.trunk,C.trunk);
        const width=scale*(.78+.16*Math.cos(a*2)), height=scale*(.88+.17*Math.sin(a));
        tree.scale.set(width,height,width*.86);
        tree.position.set(x+.63*scale*Math.cos(a),y-.28,z+.64*scale*Math.sin(a));
        tree.rotation.y=a;
        trunk.position.copy(tree.position); trunk.position.y+=height*.43;
        trunk.scale.set(width*.033,height*1.38,width*.033);
        parent.add(tree,trunk);
      }
    }
    return canopy;
  }
  function forestHorizon(parent) {
    const segments=224, canopy=forestCanopy(parent);
    function ridge(rows, kind) {
      const pos=[], colors=[], uv=[], indices=[];
      for(const distance of rows) {
        for(let i=0;i<segments;i++) {
          const a=i*2*Math.PI/segments, c=Math.cos(a), s=Math.sin(a);
          const limit=Math.min(32.5/Math.abs(c),25.5/Math.abs(s));
          const radius=limit+distance;
          const x=-1.5+c*radius,z=-5.5+s*radius;
          const rise = snowFade(distance,0,19);
          const shape = .96+.24*Math.sin(a*4+.024*distance)+.12*Math.cos(7*a-1)+.082*Math.sin(19*a+.05*distance);
          const cut = snowFade(-z,23,31)*snowFade(x,17,27);
          const tex=drift(x*.16,z*.16);
          let y, tint;
          if (kind==='hill') {
            y=distance<0 ? -.044 : (.084*distance+rise*(2.5+.99*tex))*shape;
            y*=1-.74*cut;
            if (distance<14) y+=Math.max(0,forestLevel(x,z))*(1-snowFade(distance,0,14));
            if ((distance===4.6 || distance===14 || distance===32) && !(cut>.32 && x+z>-9 && x+z<4)) {
              const phase=i*17.387+distance*3.8;
              const gap=distance===4.6 ? 5 : 3;
              if (i%gap===0 && Math.cos(phase) > -.825)
                canopy(x,y,z,2.56+distance*.089+Math.sin(phase)*.92,phase);
            }
            tint=.76+.095*tex+.075*Math.sin(x*.31+z*.17);
          } else if (kind==='range') {
            y=-.34+(17*shape+2.77*tex)*snowFade(distance,13,54)*(1-snowFade(distance,54,78));
            tint=.82+.13*tex+.074*Math.sin(x*.51-z*.36);
          } else {
            y=-.28+(36*shape+1.65*tex)*snowFade(distance,48,126)*(1-snowFade(distance,129,161));
            tint=.955+.055*tex;
          }
          const n=pos.length/3;
          pos.push(x,y,z); colors.push(tint,tint,tint);
          uv.push(x*.104,z*.104);
          if (n>=segments) {
            const next=i===segments-1?n-segments+1:n+1;
            indices.push(n-segments,next-segments,n,n,next-segments,next);
          }
        }
      }
      const geo=new THREE.BufferGeometry(), mat=groundMat(kind);
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(indices); geo.computeVertexNormals();
      mat.vertexColors=true; mat.flatShading=false;
      const mesh=new THREE.Mesh(geo,mat); mesh.receiveShadow=kind==='hill';
      parent.add(mesh);
    }
    ridge([-.72,.16,1,2.4,4.6,7.5,10,14,18,22,28,32,42,52,64],'hill');
    ridge([14,19,24,29,35,40,46,50,53,56,60,67,76,83],'range');
    ridge([47,61,76,94,107,118,124,128,134,147,162],'skyline');
  }
  // 마당에서 바라본 여섯 방향을 계절과 점등 상태가 바뀔 때만 다시 그린다.
  // 창을 돌려 볼 때는 시선과 면의 법선으로 이 장면을 읽는다.
  const probes = new Map();
  const yardCenter = { s1941: new THREE.Vector3(-57.2,2.05,-13.8), forest: new THREE.Vector3(-4.25,2.12,-5.2), spaceon: new THREE.Vector3(53.27,1.63,-2.96) };
  const room = canvasTex((ctx,n) => {
    const wall = ctx.createLinearGradient(0,0,0,n);
    ['#6a5242','#e7c99c','#e3b680','#836046','#372b26'].forEach((c,i)=>wall.addColorStop(i/4,c));
    ctx.fillStyle = wall; ctx.fillRect(0,0,n,n);
    for (const x of [.02,.34,.68]) {
      ctx.fillStyle = '#594536'; ctx.fillRect(x*n,.17*n,.177*n,.51*n);
      ctx.fillStyle = '#b09c81'; ctx.fillRect((x+.009)*n,.185*n,.157*n,.47*n);
      ctx.fillStyle = '#785942'; ctx.fillRect((x+.083)*n,.185*n,.008*n,.48*n);
    }
    ctx.fillStyle='#281e19'; ctx.fillRect(0,.086*n,n,.042*n);
    for(const x of [.23,.59,.91]) {
      ctx.fillStyle='#f2dac0'; ctx.fillRect(x*n,.303*n,n*.075,n*.193);
      ctx.fillStyle='#77634e'; ctx.fillRect((x+.007)*n,.321*n,n*.061,n*.14);
    }
    const shade = ctx.createLinearGradient(0,.62*n,0,.8*n);
    shade.addColorStop(0,'#26170e00'); shade.addColorStop(1,'#271b14bf');
    ctx.fillStyle=shade; ctx.fillRect(0,.62*n,n,.38*n);
  },1,1,512);
  // 창 가까이의 가구와 등은 뒷벽보다 시차를 작게 둔다.
  const furniture = canvasTex((ctx,n) => {
    ctx.scale(n,n);
    for (const [x,h] of [[.15,.24],[.42,.29],[.68,.23],[.896,.28]]) {
      const glow = ctx.createRadialGradient(x,h,.006,x,h,.106);
      glow.addColorStop(0,'#fffad8b8'); glow.addColorStop(1,'#ffdb8f00');
      ctx.fillStyle = glow; ctx.fillRect(0,0,1,1);
      ctx.fillStyle = '#433328'; ctx.fillRect(x-.001,0,.002,h);
      ctx.fillStyle = '#fffbe6'; ctx.beginPath(); ctx.ellipse(x,h,.019,.023,0,Math.PI,2*Math.PI); ctx.fill();
    }
    for (const x of [.027,.343,.71]) {
      ctx.fillStyle='#423126'; ctx.fillRect(x,.697,.239,.019);
      for (const t of [.014,.213]) ctx.fillRect(x+t,.713,.008,.161);
      for (const t of [.03,.101,.17]) {
        ctx.fillStyle='#5d4331'; ctx.fillRect(x+t,.643,.052,.053);
        ctx.fillRect(x+t,.748,.052,.018);
        for(const d of [0,.046])ctx.fillRect(x+t+d,.671,.006,.226);
      }
    }
  },1,1,512);
  room.wrapT = furniture.wrapT = THREE.ClampToEdgeWrapping;
  const glassUniforms = {
    panorama:{value:null}, center:{value:yardCenter.s1941}, room:{value:room}, furniture:{value:furniture},
    lit:{value:0}, daylight:{value:1}, reflection:{value:0}
  };
  function windowGlass(open = false) {
    return new THREE.ShaderMaterial({
      name:'glass', transparent:open, depthWrite:!open, side:open ? THREE.DoubleSide : THREE.FrontSide,
      uniforms:glassUniforms, defines:open ? {CORRIDOR:1} : {},
      vertexShader:`
        varying vec3 world, facing;
        varying vec2 paneUV;
        void main(){
          mat4 local = modelMatrix;
          #ifdef USE_INSTANCING
            local = local * instanceMatrix;
          #endif
          world = (local * vec4(position,1.)).xyz;
          facing = normalize(mat3(local)*normal);
          paneUV = uv;
          gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
        }`,
      fragmentShader:`
        varying vec3 world, facing;
        varying vec2 paneUV;
        uniform samplerCube panorama;
        uniform sampler2D room, furniture;
        uniform vec3 center;
        uniform float lit, daylight, reflection;
        void main(){
          vec3 n = gl_FrontFacing ? facing : -facing;
          vec3 eye = normalize(cameraPosition-world);
          float cosA = clamp(dot(n,eye),.001,1.);
          float edge = pow(1.-cosA,4.);
          vec3 ray = reflect(-eye,n);
          // 가까운 거리의 마당 바닥과 멀리 있는 수관의 반사가 서로 다른 속도로 움직인다.
          vec3 offset = world-center;
          float ground = max(world.y,.12)/max(-ray.y,.01);
          float dist = mix(18.,clamp(ground,2.8,15.),smoothstep(.02,.46,-ray.y));
          vec3 projected = ray + offset / (dist + .6*length(offset));
          vec3 view = textureCube(panorama,normalize(projected),.45).rgb;
          view = mix(vec3(.15,.22,.25),view,reflection)*vec3(.81,.94,.99)*(.48+.51*daylight);
          #ifdef CORRIDOR
            gl_FragColor = vec4(view + vec3(.018,.027,.03), .105+.12*daylight+.41*edge);
          #else
            vec3 side = vec3(n.z,0.,-n.x);
            vec2 st = vec2(dot(world,side)*.097, .135+.75*paneUV.y);
            vec2 shift = vec2(dot(eye,side)*.097, eye.y*.23)/max(cosA,.3);
            vec3 back = texture2D(room,st-shift*2.2).rgb;
            vec4 front = texture2D(furniture,st-shift*.84);
            vec3 inside = mix(back,front.rgb,front.a);
            inside *= mix(vec3(.10,.14,.155)*(.48+.52*daylight),vec3(1.65,1.12,.76),lit);
            vec2 margin = min(paneUV,1.-paneUV);
            inside *= .68+.32*smoothstep(.0,.07,min(margin.x,margin.y));
            float sheen = mix(.35,.115,lit)+.54*edge;
            gl_FragColor = vec4(mix(inside,view,sheen)+vec3(.007,.012,.015),1.);
          #endif
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
  }
  const corridorGlass = windowGlass(true);
  C.glass = windowGlass();
  function setGlass(lit, day) {
    const key = state.place;
    glassUniforms.lit.value = lit ? 1 : 0;
    glassUniforms.daylight.value = day;
    glassUniforms.center.value = yardCenter[key];
    if (!probes.has(key)) {
      const target = new THREE.WebGLCubeRenderTarget(coarse ? 128 : 256, { generateMipmaps:true, minFilter:THREE.LinearMipmapLinearFilter });
      const camera = new THREE.CubeCamera(.14,58,target);
      camera.position.copy(yardCenter[key]);
      probes.set(key,{target,camera});
    }
    const probe = probes.get(key), signature = state.season+'/'+(lit ? 'on' : 'off');
    glassUniforms.panorama.value = probe.target.texture;
    // 해 질 녘으로 전환 중에는 직전 반사를 유지하고 조명이 자리를 잡은 뒤 한 번만 갱신한다.
    glassUniforms.reflection.value = probe.signature ? 1 : 0;
    if (probe.signature === signature || lightTween || snapping || R.plots.some(g=>g.visible !== (g.userData.place === key))) return;
    const bg = scene.background, pending = renderer.shadowMap.needsUpdate;
    scene.background = new THREE.Color(lit ? '#495172' : '#b5d1e2');
    C.glass.visible = corridorGlass.visible = false;
    renderer.shadowMap.needsUpdate = false;
    try {
      probe.camera.update(renderer,scene);
      probe.signature = signature;
      glassUniforms.reflection.value = 1;
    } finally {
      renderer.shadowMap.needsUpdate = pending;
      C.glass.visible = corridorGlass.visible = true;
      scene.background = bg;
    }
  }
  const leafCycle = new Map();
  function seasonalLeaf(spring,green,autumn) {
    const m = M(green || spring || autumn, { name:'leaf', vertexColors:true });
    leafCycle.set(m,{spring,green,autumn});
    return m;
  }
  const springBloom = color => seasonalLeaf(color,null,null);
  const decidMats = [seasonalLeaf('#aaba64','#6d8a50','#bf542b'),
    seasonalLeaf('#8caa59','#577748','#df9231'),seasonalLeaf('#bfca86','#839655','#ac3521')];
  const larchLeafMat = seasonalLeaf('#a5bc66','#66854d','#cf8a2d');
  C.conifer.vertexColors = true;
  const roofMat = (color, o) => M(color, { name: 'roof', side: THREE.DoubleSide, ...o });

  // ---------- 형태 ----------
  const shade = (o) => { o.castShadow = true; o.receiveShadow = true; return o; };
  function box(w, h, d, mat, x, y, z, parent, cast = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); if (cast) shade(m); else m.receiveShadow = true;
    parent.add(m); return m;
  }
  function gableGeo(w, d, h) {
    const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(-w / 2, 0, 0); return g;
  }
  function softTexture(inner, outer) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer);
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const blobMat = new THREE.MeshBasicMaterial({ map: softTexture('rgba(0,0,0,0.5)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false });
  const glowMat = new THREE.SpriteMaterial({ opacity:.45, map: softTexture('rgba(255,198,106,1)', 'rgba(255,198,106,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  function building({ w, d, h, wall, roof, roofH, x = 0, z = 0, rot = 0, win = [], parent, over = 0.6, blob = true, cap }) {
    const g = new THREE.Group();
    if (blob) { const b = new THREE.Mesh(new THREE.PlaneGeometry(w + 2.6, d + 2.6), blobMat); b.rotation.x = -Math.PI / 2; b.position.y = 0.045; b.renderOrder = 1; g.add(b); }
    box(w, h, d, wall, 0, h / 2, 0, g);
    // 박공 벽은 외벽에 맞추고, 양쪽 지붕판만 처마 끝까지 뻗는다.
    const run = d / 2 + over, length = Math.hypot(run, roofH), slope = Math.atan2(roofH, run);
    const end = new THREE.Mesh(gableGeo(w, d, roofH * d / (2 * run)), cap || wall);
    end.position.y = h + over * roofH / run - .06; g.add(shade(end));
    box(w, end.position.y - h + .012, d, wall, 0, (end.position.y + h)/2, 0, g);
    const trim = wall === sidingWall ? W.woodFrame : roof;
    if (wall === sidingWall) roof.map = shingles;
    for (const dir of [-1,1]) {
      const plane = box(w + over * 2, .14, length, roof, 0, h + roofH / 2, dir * run / 2, g);
      plane.rotation.x = slope * dir;
      const uv = plane.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w+over*2), uv.getY(i)*length);
      for (const x of [-1,1]) {
        box(.095, .2, length + .09, trim, x * (w/2 + over), h + roofH / 2 - .038, dir * run / 2, g).rotation.x = dir * slope;
      }
      box(w + 2*over, .15, .09, trim, 0, h - .033, dir * run, g);
    }
    box(w + 2*over + .09, .11, .18, roof, 0, h + roofH + .03, 0, g);
    // 처마 위에 밀린 눈과 용마루를 따라 드러나는 지붕. 물매를 따라 두께를 달리한다.
    snowLayer(g,w+2*over+.075,run*2+.055,0,h+.069,0,.208,(x,z)=>{
      const r=Math.abs(z)/run;
      const eave=snowRidge((r-.92)/.085);
      const patch=snowFade(drift(.67*x,.66*z+2),.51,1.02)*snowFade(r,.15,.65);
      return roofH*(1-r)+.041*eave-.19*patch;
    });
    windows(g, w, d, win);
    g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g); return g;
  }
  // 나무 (고정 시드로 크기·방향을 조금씩 다르게)
  let seed = 20261012;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // 수관과 가지의 배치를 고정하고 계절에 따라 잎과 눈 재질을 전환한다.
  const UP = new THREE.Vector3(0, 1, 0);
  const TG = {
    trunk: new THREE.CylinderGeometry(.55, 1, 1, 7, 1, true),
    blob: new THREE.IcosahedronGeometry(1, 0),
    tuft: new THREE.IcosahedronGeometry(1, 1),
    drift: new THREE.SphereGeometry(1, 7, 4)
  };
  for (const geom of [TG.tuft, TG.blob]) {
    const pos = geom.attributes.position, colors = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      // 같은 꼭짓점에는 같은 변위를 줘서 잎 덩어리 사이가 갈라지지 않는다.
      const k = Math.sin(x * 14.6 + y * 5.2 + z * 33);
      const d = 1 + .16 * k;
      pos.setXYZ(i, x * d, y + .12 * k, z * d);
      const shade = .92 + .14 * k + y * .26;
      colors.push(shade, shade, shade * .96);
    }
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geom.computeVertexNormals();
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const radial = (a, r, y) => V(Math.cos(a) * r, y, Math.sin(a) * r);
  // 잎과 꽃은 식물 종류별로 한 번만 그린다. 반투명 정렬 없이 잎 사이로 배경과 빛이 통한다.
  const leafMaps = new Map(), entranceFlowers = new Map();
  function foliageMap(type) {
    if (leafMaps.has(type)) return leafMaps.get(type);
    let pattern = 31991;
    const roll = () => (pattern = pattern * 16807 % 2147483647) / 2147483647;
    const map = canvasTex((ctx,n) => {
      ctx.scale(n/512,n/512);
      const stem = (x,y,u,v,w,c) => {
        ctx.strokeStyle = c; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v); ctx.stroke();
      };
      function oval(x,y,w,h,a,c) {
        ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x,y,w,h,a,0,Math.PI*2); ctx.fill();
      }
      const tone = k => 'rgb('+k+','+k+','+Math.round(k*.94)+')';
      if (type==='flower' || type==='blossom') {
        const dense = type==='blossom';
        for (let i=0;i<(dense?164:9);i++) {
          const a = i*2.4, r = Math.sqrt(i)*(dense?16.5:57), x = 256+Math.cos(a)*r, y = 256+Math.sin(a)*r;
          const size = dense ? 9+roll()*13 : 39+roll()*26;
          for (let j=0;j<5;j++) {
            const b = a+j*1.257;
            oval(x+size*.56*Math.cos(b),y+size*.56*Math.sin(b),size*.63,size*.48,b,tone(216+Math.floor(roll()*39)));
          }
          oval(x,y,size*.27,size*.27,0,'#d29344');
          for (let j=0;j<8;j++) oval(x+size*.29*Math.cos(j*.79),y+size*.29*Math.sin(j*.79),3.6,3.6,0,'#ffdf97');
        }
        return;
      }
      if (type==='needle') {
        stem(256,492,256,34,10,'#838379');
        for (let i=0;i<29;i++) {
          const sign=i%2 ? -1 : 1, f=i/29;
          const x=256+sign*(195-126*f)*(.78+.27*roll()), y=329-280*f;
          const u=256, v=470-392*f;
          stem(u,v,x,y,8-4*f,'#a8a99c');
          for (let j=0;j<54;j++) {
            const b=j/54, side=j%2 ? 1 : -1;
            const l=17+roll()*21, p=u+(x-u)*b, q=v+(y-v)*b;
            stem(p,q,p+sign*l*(.55+side*.58),q-l*(.72-side*.67),3+roll()*4,tone(147+Math.floor(roll()*108)));
          }
        }
        return;
      }
      const birch = type==='birch', count=birch ? 8 : 11;
      for (let j=0; j<count; j++) {
        const a = j*2.4, r = 159*Math.sqrt((j+.52)/count);
        const x = 256+Math.cos(a)*r, y = 246+Math.sin(a)*r;
        stem(251,414,x,y,2.5,'#64644a');
        for (let i=0;i<(birch?35:47);i++) {
          const b=roll()*6.283, l=87*Math.sqrt(roll());
          const p=x+Math.cos(b)*l, q=y+Math.sin(b)*l;
          const h=(birch ? 11 : 14)+roll()*11;
          const c = Math.round(139+roll()*92+21*l/87);
          const d = birch ? .42*Math.cos(b)+roll()*.4 : b+.46;
          oval(p,q,h*(birch?.69:.52),h,d,tone(c));
          if (i%3===0) stem(p,q,p-.89*h*Math.sin(d),q+.89*h*Math.cos(d),1.6,'#eeeace90');
        }
      }
    },1,1,512);
    map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
    map.anisotropy = 2; leafMaps.set(type,map); return map;
  }
  const breeze = {value:0}, leafRange = {value:1};
  function updateFoliage(camera, seconds) {
    breeze.value = seconds;
    leafRange.value = THREE.MathUtils.clamp(camera.projectionMatrix.elements[5]*.46,.72,1.55);
  }
  function foliageMaterial(m,type='leaf') {
    if (m.userData.foliage) return m;
    m.userData.foliage = true;
    Object.assign(m,{map:foliageMap(type),side:THREE.DoubleSide,flatShading:false,vertexColors:true,
      alphaTest:type==='flower' ? .29 : .31,roughness:.92});
    // 절대 위치에 따라 바람의 위상을 맞춘다. 먼 잔잎만 뿌리로 접고 큰 잎 무리는 그대로 둔다.
    m.onBeforeCompile = shader => {
      shader.uniforms.breeze = breeze; shader.uniforms.leafRange = leafRange;
      shader.vertexShader = 'uniform float breeze, leafRange; attribute vec4 leafRoot;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          mat4 treeFrame = modelMatrix;
          #ifdef USE_INSTANCING
            treeFrame *= instanceMatrix;
          #endif
          vec3 root = (treeFrame * vec4(leafRoot.xyz, 1.0)).xyz;
          float reach = distance(root, cameraPosition) / leafRange;
          transformed = mix(transformed, leafRoot.xyz, leafRoot.w * smoothstep(14., 34., reach));
          vec3 pt = (treeFrame * vec4(transformed, 1.0)).xyz;
          float wave = sin(breeze*1.44 + pt.x*.63 + pt.z*.31);
          float rustle = sin(breeze*3.32 + pt.y*3.21 + pt.z*2.6);
          transformed.xz += vec2(.027,.016) * (wave+.29*rustle) * (.23+.77*uv.y) * smoothstep(0.,1.,breeze);
        `);
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `
        #include <normal_fragment_begin>
        normal = normalize(normal*.63 + viewMatrix[1].xyz*.37);
      `);
    };
    return m;
  }
  function leafPile() { return {pos:[],uv:[],color:[],anchor:[],index:[]}; }
  function leafCard(p,center,right,up,tint=1,detail=false) {
    const n = p.pos.length/3;
    p.index.push(n,n+1,n+2,n,n+2,n+3);
    for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      const v = center.clone().addScaledVector(right,a).addScaledVector(up,b);
      const c = (b<0 ? .78 : 1.29)*tint;
      p.pos.push(v.x,v.y,v.z); p.uv.push((a+1)/2,(b+1)/2);
      p.color.push(c,c,c*.97); p.anchor.push(center.x,center.y,center.z,detail?1:0);
    }
  }
  function leafMesh(p) {
    const geo = new THREE.BufferGeometry();
    for (const [key,data,n] of [['position',p.pos,3],['color',p.color,3],['uv',p.uv,2],['leafRoot',p.anchor,4]]) {
      geo.setAttribute(key,new THREE.Float32BufferAttribute(data,n));
    }
    geo.setIndex(p.index); geo.computeVertexNormals(); return geo;
  }
  // 여러 방향을 향한 작은 잎 무리로 위에서 보거나 아래에서 올려다볼 때 모두 깊이를 남긴다.
  function leafCloud(n,flower=false) {
    const pile = leafPile();
    for (let i=0;i<n;i++) {
      const az=i*2.4, detail=i>=6, w=detail?.51:(flower?1.05:.89);
      const center=radial(az,flower?.08:detail?.76:.35,flower?0:.41*Math.sin(i*1.84));
      const along=radial(az+1.57,w*.85*Math.sin(i*1.86),w*(.58+.48*Math.cos(i*1.86)**2));
      if (i===2) along.set(-w*Math.sin(az),.09,w*Math.cos(az));
      leafCard(pile,center,radial(az,w,.13*Math.sin(i)),along,.98+.18*Math.sin(i),detail);
    }
    return leafMesh(pile);
  }
  TG.foliage = leafCloud(13); TG.sprig = leafCloud(5); TG.blossom = leafCloud(3,true);
  function treeBase(parent, x, y, z, s, spread) {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = rand() * 6.28; parent.add(g);
    if (y < .08) {
      const shadow = strip(g, spread, spread, 0, 0, 0, blobMat, (.052 - Math.max(0,y)) / s);
      shadow.renderOrder = 1;
      const bank = new THREE.Mesh(TG.drift, C.snow);
      bank.scale.set(spread*.22, .136+.026*spread, spread*.176);
      bank.position.set(.08,.063,-.056); bank.receiveShadow = true; g.add(bank);
    }
    return g;
  }
  function limb(g, from, to, r, mat = C.trunk) {
    const dir = to.clone().sub(from), mesh = new THREE.Mesh(TG.trunk, mat);
    mesh.position.lerpVectors(from, to, .5);
    mesh.scale.set(r, dir.length() + r * .45, r);
    mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
    g.add(shade(mesh));
    // 굵고 옆으로 뻗은 가지의 윗면에만 눈을 얹는다. 수평에 가까울수록 두텁게 쌓인다.
    if (r < .035 || from.y < 1 || Math.abs(dir.y) > .91) return;
    const side = dir.clone().cross(UP), exposure = side.length();
    side.normalize();
    const top = side.clone().cross(dir);
    const snow = new THREE.Mesh(TG.drift, C.snow);
    snow.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, dir, top));
    snow.position.copy(mesh.position).addScaledVector(top, .74 * r);
    snow.scale.set(1.04 * r, mesh.scale.y * .49, .36 * r + .046 * exposure);
    snow.receiveShadow = true;
    g.add(snow);
  }
  function crown(g, pt, width, height, mat, geom = TG.tuft) {
    const isCrown = geom===TG.tuft || geom===TG.blob, flower=width<.09;
    if (isCrown) {
      geom = flower ? TG.blossom : geom===TG.tuft ? TG.foliage : TG.sprig;
      foliageMaterial(mat,flower?'flower':'leaf');
    }
    const m = new THREE.Mesh(geom, mat);
    m.scale.set(width, height, width * (.82 + .29 * rand()));
    m.rotation.set(.15 * (rand() - .5), rand() * 6, .18 * (rand() - .5));
    m.position.copy(pt);
    g.add(shade(m));
    if (entranceFlowers.has(mat)) {
      const petals = new THREE.Mesh(TG.foliage, entranceFlowers.get(mat));
      petals.position.copy(pt); petals.scale.copy(m.scale); petals.rotation.copy(m.rotation);
      g.add(shade(petals));
    }
    return m;
  }
  function broadleaf(g, mat = decidMats[Math.floor(rand() * 3)]) {
    const fork = V(.12, 1.65, -.06);
    limb(g, V(0, -.15, 0), fork, .174);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, length = .72 + rand() * .42;
      const start = fork.clone().multiplyScalar(.67 + .32 * ((i * 3) % n) / (n-1));
      const bend = fork.clone().add(radial(a, length * .62, .68 + Math.sin(i*45)*.59 + rand() * .62));
      const tip = bend.clone().add(radial(a + .24, length * .42, .58 + rand() * .6));
      limb(g, start, bend, .081);
      limb(g, bend, tip, .05);
      const r = .88;
      for (const side of [-1, 1]) {
        const shoot = tip.clone().add(radial(a + side * 1.2, .62 * r, (.3 + rand() * .6) * r));
        limb(g, tip, shoot, r * .033);
        crown(g, shoot, r * (.77 + rand() * .3), r * .76, mat);
        const outer = shoot.clone().add(radial(a, .76*r, -.34*r));
        crown(g, outer, .53*r, .48*r, mat, TG.blob);
        limb(g, shoot, outer, .022*r);
        for (const k of [-1,1]) {
          const spur=shoot.clone().add(radial(a+1.2*k,.48,.36+.18*side));
          limb(g,shoot,spur,.014);
          limb(g,spur,spur.clone().add(radial(a+k*.53,.27,.19)),.009);
        }
      }
    }
    crown(g, V(0, 4.04, 0), 1.15, 1.05, mat);
  }
  function decid(parent, x, z, s = 1, y = H(parent, x, z), mat) {
    const cycle = leafCycle.get(mat);
    if (cycle?.spring && !entranceFlowers.has(mat)) {
      const c = new THREE.Color(cycle.spring);
      if (c.r>c.g*1.2 && c.b>c.g) {
        entranceFlowers.set(mat,foliageMaterial(springBloom(cycle.spring),'blossom'));
        cycle.spring=null;
      }
    }
    broadleaf(treeBase(parent, x, y, z, s * (.9 + rand() * .2), 4),mat);
  }
  function conifer(parent, x, z, s = 1, y = H(parent, x, z)) {
    evergreen(treeBase(parent, x, y, z, s * (.9 + rand() * .2), 4.5), C.conifer, false);
  }
  function larch(parent, x, z, s = 1, y = H(parent, x, z)) {
    evergreen(treeBase(parent, x, y, z, s, 3), larchLeafMat, true);
  }
  // 길에서 올려다본 모습에 맞춰 수관보다 긴 흰 줄기, 수피의 가로 무늬와 검은 가지 자국을 만든다.
  const birchForms = [];
  let barkSeed = 841;
  const fleck = () => (barkSeed = barkSeed * 16807 % 2147483647) / 2147483647;
  const bark = document.createElement('canvas');
  bark.width = 256; bark.height = 1536;
  const ink = bark.getContext('2d');
  const paper = ink.createLinearGradient(0,0,0,bark.height);
  ['#847c70','#e4e1d8','#fffdf7','#f6f4ef','#aaa292'].forEach((c,i)=>paper.addColorStop([0,.27,.6,.91,1][i],c));
  ink.fillStyle = paper; ink.fillRect(0,0,256,1536);
  for (let i=0; i<1560; i++) {
    ink.fillStyle = i%3 ? '#493a3033' : '#ffffff7c';
    ink.fillRect(256*fleck(),1536*fleck(),2+fleck()*42, .7+fleck()*2.6);
  }
  for (let i=0; i<62; i++) {
    const u=256*fleck(), v=1536*fleck(), r=4+fleck()*14;
    ink.fillStyle = '#382f29cd';
    ink.beginPath(); ink.moveTo(u-r,v-4); ink.lineTo(u,v-9);
    ink.lineTo(u+r,v-3); ink.lineTo(u+r*1.83,v+3); ink.lineTo(u,v); ink.closePath(); ink.fill();
    ink.fillRect(u-r*2,v+4,3*r,1.8);
  }
  for (let i=0; i<210; i++) {
    ink.fillStyle = '#352c26b3';
    ink.fillRect(fleck()*256,1536-75*fleck()**2,1+fleck()*9,4+fleck()*39);
  }
  C.birchTrunk.map = new THREE.CanvasTexture(bark);
  C.birchTrunk.map.colorSpace = THREE.SRGBColorSpace;
  C.birchTrunk.map.anisotropy = 4;
  C.birchTrunk.flatShading = false;
  C.birchTrunk.color.set('#ffffff');
  // 기존 수피와 잎 무늬를 그린 직후의 시드. 텍스처 밀도를 바꿔도 자작나무와 하층 식생의 배치는 그대로다.
  barkSeed = 207545676;
  // 한 잎 묶음의 빈틈으로 나뭇가지와 하늘이 비친다. 가을에는 바깥쪽 잎부터 떨어진다.
  const sprays = [
    seasonalLeaf('#c6db89','#88b346','#ffcc48'),
    seasonalLeaf(null,'#a5c867','#e4ad38'),
    seasonalLeaf(null,'#659541',null)
  ];
  for (const m of sprays) foliageMaterial(m,'birch');
  const branchBark = M('#63564a');
  function birchForm(variant) {
    const tree = new THREE.Group(), tilt = .17+fleck()*.61;
    const axis = t => V(tilt*t + .115*Math.sin(t*7), 10.9*t-.08, .12*Math.sin(t*9+variant)+.13*t);
    const shaft = new THREE.CylinderGeometry(.009,.104,1,9,12,true);
    const trunk = shaft.attributes.position;
    for (let i=0; i<trunk.count; i++) {
      const t = trunk.getY(i)+.5, at = axis(t), scale = t===0 ? 1.44 : 1;
      trunk.setXYZ(i,at.x+scale*trunk.getX(i),at.y,at.z+scale*trunk.getZ(i));
    }
    shaft.computeVertexNormals(); tree.add(shade(new THREE.Mesh(shaft,C.birchTrunk)));
    const foliage = [leafPile(),leafPile(),leafPile()], twigs = [];
    // 그루별 오브젝트 수를 줄이기 위해 가는 가지는 한 번에 묶는다.
    function twig(p,q,r) {
      const axis=q.clone().sub(p).normalize(), u=axis.clone().cross(UP).normalize(), v=axis.clone().cross(u);
      const offsets=[0,1,2].map(j=>u.clone().multiplyScalar(Math.cos(j*2.094)).addScaledVector(v,Math.sin(j*2.094)));
      for (let j=0;j<3;j++) {
        const a=offsets[j], b=offsets[(j+1)%3];
        const p0=p.clone().addScaledVector(a,r), p1=p.clone().addScaledVector(b,r);
        const q0=q.clone().addScaledVector(a,r*.5), q1=q.clone().addScaledVector(b,r*.5);
        for(const pt of [p0,p1,q0,p1,q1,q0]) twigs.push(pt.x,pt.y,pt.z);
      }
    }
    function leaves(pt,az,w,h,slot,detail=false) {
      const across=radial(az,w,0);
      const up=radial(az+1.57,h*(.48+.33*Math.cos(az)),h);
      leafCard(foliage[slot],pt,across,up,.97+.15*Math.sin(az),detail);
    }
    for (let i=0;i<17;i++) {
      const t = .34+.625*(i+.4*fleck())/17, a=i*2.4+.4*fleck();
      const base=axis(t), len=(.61+.88*Math.sin(4.4*(t-.3)))*(.77+.42*fleck());
      const elbow=base.clone().add(radial(a,len*.53,.27+fleck()*.5));
      const tip=elbow.clone().add(radial(a+.24,.56*len,.19+fleck()*.65));
      twig(base,elbow,.034-.016*t);
      twig(elbow,tip,.017);
      if (i<2) continue;
      for (const sign of [-1,1]) {
        const shoot=tip.clone().add(radial(a+sign*1.3,len*.39,.44*fleck()-.21));
        twig(sign<0 ? elbow : tip,shoot,.011);
        const droop = shoot.clone().add(radial(a+sign*.84,.26,-.29-.14*Math.sin(a)));
        twig(shoot,droop,.007);
        twig(droop,droop.clone().add(radial(a+sign*1.42,.17,-.22)),.0037);
        leaves(droop,a+sign*.38,.38,.54,(i+variant)%3,true);
        leaves(shoot,a+sign*1.21,.47,.55+.21*fleck(),(i+variant+(sign<0?1:0))%3);
        leaves(tip.clone().lerp(shoot,.55),a-.7*sign,.54,.51,2);
        leaves(elbow.clone().lerp(tip,.64),a+sign*.9,.43,.61,sign>0?2:(variant+i)%3);
      }
    }
    const branches = new THREE.BufferGeometry();
    branches.setAttribute('position', new THREE.Float32BufferAttribute(twigs,3));
    branches.computeVertexNormals(); tree.add(shade(new THREE.Mesh(branches,branchBark)));
    foliage.forEach((p,j)=> tree.add(shade(new THREE.Mesh(leafMesh(p),sprays[j]))));
    return tree;
  }
  function birch(parent,x,z,s=1,y=H(parent,x,z)) {
    const g=treeBase(parent,x,y,z,s*(.88+rand()*.23),2.6);
    const variant = Math.floor(rand()*4);
    if (!birchForms[variant]) birchForms[variant] = birchForm(variant);
    g.name='자작나무';
    g.scale.y *= .87+rand()*.26;
    g.add(birchForms[variant].clone());
  }
  // IMG_7901과 현관 영상의 구상나무. 아래쪽 줄기는 드러나고 넓게 퍼진 각 층의 끝이 살짝 들린다.
  const firNeedles=M('#517862',{name:'leaf',vertexColors:true});
  leafCycle.set(firNeedles,{spring:'#83a788',green:'#698f70',autumn:'#587d5c',snow:'#537265'});
  function koreanFir(parent,x,z,s,y) {
    const tree=treeBase(parent,x,y,z,s,4.6);
    tree.name='구상나무';
    evergreen(tree,firNeedles,false);
  }
  function evergreen(g, mat, larch) {
    const korean=mat===firNeedles;
    // 줄기와 가지, 바늘잎, 적설을 수종별로 한 번만 만들고 그루마다 함께 변형한다.
    const key = korean ? 'koreanFirBoughs' : larch ? 'larchBoughs' : 'firBoughs';
    if (!TG[key]) {
      const wood = [], needles = leafPile(), snow = [];
      const triangle = (dst, a, b, c) => dst.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      function geometry(points) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
        geo.computeVertexNormals();
        return geo;
      }
      // 굵은 줄기는 중간에서 한 번 가늘어지고, 잔가지는 끝점으로 모인다.
      function branch(base, tip, r, endR = 0, n = 3) {
        const axis = tip.clone().sub(base).normalize();
        const u = axis.clone().cross(Math.abs(axis.y) > .9 ? V(1,0,0) : UP).normalize();
        const v = axis.clone().cross(u);
        const ring = Array.from({length:n}, (_, i) => {
          const a = i * 2 * Math.PI / n;
          return u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
        });
        for (let i = 0; i < n; i++) {
          const p = ring[i], q = ring[(i+1)%n];
          const a = base.clone().addScaledVector(p,r), b = base.clone().addScaledVector(q,r);
          const c = tip.clone().addScaledVector(p,endR);
          triangle(wood,a,b,c);
          if (endR) triangle(wood,b,tip.clone().addScaledVector(q,endR),c);
        }
      }
      branch(V(0,-.15,0), V(0,3,0), larch ? .124 : .156, .086, 7);
      branch(V(0,3,0), V(0,6.11,0), .086, 0, 7);
      // 낙엽송의 긴 맨줄기에는 잎이 없는 짧은 가지도 남는다.
      if (larch) for (let i = 0; i < 5; i++) {
        const y = 1.26 + i*.19;
        branch(V(0,y,0), radial(2.4*i,.3+i*.048,y-.11), .036);
      }
      const counts = korean ? [8,8,7,7,7,6,6,6,5,4] : larch ? [6,6,6,5,5,5,4,3] : [7,7,7,6,6,6,5,4];
      for (let level = 0; level < counts.length; level++) {
        const t = level / (counts.length-1), count = counts[level];
        for (let j = 0; j < count; j++) {
          const k = level*37 + j*13, sway = Math.sin(k*1.71);
          const a = level*2.4 + j*2*Math.PI/count + .12*sway;
          const y = (korean ? 1.78+4.06*t : larch ? 2.42+3.22*t : 1.28+4.27*t) + (korean?.067:.117)*Math.cos(k*2.17);
          const span = korean ? 1.79*(1-.91*Math.pow(t,1.24))*(.95+.125*sway) : (larch ? 1.39 : 1.78) * (1-.76*t*t) * (.93 + .13*sway);
          const width = span*(korean ? .377 : larch ? .344 : .443), depth = larch ? .16 : .31;
          const rise = korean ? .036+.15*sway+.26*t : (larch ? -.08 : -.28) + .19*sway + .53*t*t;
          const point = (r, side, h) => radial(a, span*r, y + rise*r + h)
            .add(radial(a+Math.PI/2, width*side, 0));
          const base = point(0,0,0), elbow = point(.5,0,-.044);
          if (larch) {
            branch(base,elbow,.036-.018*t,.021-.01*t);
            branch(elbow,point(.98,0,.047),.023-.01*t);
            for (const side of [-1,1]) {
              branch(elbow,point(.78,side*.63,.084+.048*side*sway),.015-.006*t);
            }
          } else {
            branch(base,point(.94,0,-.043),.046-.027*t);
            for (const sign of [-1,1]) branch(elbow,point(.78,sign*.67,.02),.018-.008*t);
          }
          // 가지를 따라 좌우로 갈라지는 잎 다발. 아래는 짙고 바깥 새순은 밝게 둔다.
          const rim = [
            point(.018,0,0), point(.46,.94,.03), point(.55,.54,-.062),
            point(.84,.76,-.06+.085*sway), point(1,0,.072),
            point(.81,-.72,-.07-.076*sway), point(.53,-.48,-.045), point(.41,-1,.016)
          ];
          const top = point(.394,0,depth*(1-.16*t) + .09*t);
          const tone = korean ? 1.05+.58*t+.17*sway : .98+.23*t+.13*Math.cos(k);
          if (korean) {
            // 바늘잎이 수평 한 면으로 보이지 않게 가지 끝과 잎 뒷면에 밝은 새순을 겹친다.
            for (const sign of [-1,1]) {
              const axis=point(1,sign*.36,.18).sub(point(.31,0,.01)).multiplyScalar(.55);
              leafCard(needles,point(.71,sign*.17,.1),radial(a+Math.PI/2,.74*width,sign*.072),axis,tone*1.31);
              leafCard(needles,point(.84,sign*.36,.19),radial(a+Math.PI/2,.42*width,.03),radial(a,.22*span,.157),tone*1.54,true);
            }
          }
          // 둥글게 벌어진 전나무와 성긴 낙엽송의 가지를 따라 좌우 잎을 따로 놓는다.
          const side = radial(a+Math.PI/2,width*(larch?1.05:1.18),.03*sway);
          const along = point(1.08,0,.11).sub(base).multiplyScalar(.54);
          leafCard(needles,point(.5,0,.03),side,along,tone);
          for (const sign of [-1,1]) {
            const tipSide = side.clone().multiplyScalar(.69);
            tipSide.y = sign*depth*.71;
            const tipAxis = point(.95,sign*.65,.13).sub(point(.13,0,.02)).multiplyScalar(.53);
            leafCard(needles,point(.53,sign*.36,.065),tipSide,tipAxis,tone*.96);
            const upper = tipAxis.clone(); upper.y+=depth*.44;
            leafCard(needles,point(.52,sign*.58,depth*.57),tipSide.clone().multiplyScalar(.75),upper,tone*1.13,true);
          }
          // 눈은 위쪽 면의 일부만 덮어 끝의 바늘잎과 층 사이의 틈을 남긴다.
          const cap = !larch && rim.map((p,i) => p.clone().lerp(top,.18+.1*Math.sin(k+i)).addScaledVector(UP,.008));
          const snowTop = !larch && top.clone().addScaledVector(UP,.062+.04*(1-t));
          for (let i = 0; i < rim.length; i++) {
            const next = (i+1)%rim.length;
            if (cap) triangle(snow,snowTop,cap[i],cap[next]);
          }
        }
      }
      TG[key] = { wood:geometry(wood), needles:leafMesh(needles), snow:larch ? null : geometry(snow) };
    }
    const parts = TG[key];
    g.scale.x *= .91 + rand()*.18;
    g.scale.z *= .91 + rand()*.18;
    g.add(shade(new THREE.Mesh(parts.wood,C.trunk)), shade(new THREE.Mesh(parts.needles,foliageMaterial(mat,'needle'))));
    if (parts.snow) {
      const cap = new THREE.Mesh(parts.snow,C.snow);
      cap.receiveShadow = true;
      g.add(cap);
    }
  }
  // pf-fo-cherry의 돌배나무 꽃은 짧은 가지마다 여러 송이씩 피고 흰 꽃잎 가운데 붉은 꽃받침이 보인다.
  // 가는 가지와 꽃잎을 한 그림에 담아 나무 전체에 하나의 봄 전용 메시로 쓴다.
  function wildPearSprays(tree) {
    const pile=leafPile();
    let seed=41783;
    const roll=()=>(seed=seed*16807%2147483647)/2147483647;
    const mat=foliageMaterial(springBloom('#fff5f5'),'flower');
    mat.map=canvasTex(ctx=>{
      const buds=[];
      function stem(x,y,u,v,w) {
        ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v);
        ctx.lineWidth=w; ctx.strokeStyle='#63483e'; ctx.stroke();
      }
      stem(256,510,247,275,5); stem(247,275,277,46,3.5);
      for(let i=0;i<9;i++) {
        const x=i<4?251:247+6*(i-4), y=441-i*42;
        const sign=i%2 ? -1 : 1, dx=sign*(i<7?112+roll()*88:52), dy=-48-roll()*60;
        stem(x,y,x+dx,y+dy,2.8);
        for(let j=0;j<11;j++) {
          const t=.04+j*.09, u=x+dx*t, v=y+dy*t;
          const p=u+(roll()-.5)*42, q=v+(roll()-.64)*69;
          const size=10+roll()*13;
          if(p<size+2 || p>510-size || q<size+2) continue;
          stem(u,v,p,q,1.8); buds.push([p,q,size]);
        }
      }
      function oval(x,y,w,h,a,col) {
        ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(x,y,w,h,a,0,Math.PI*2); ctx.fill();
      }
      for(const [x,y,r] of buds) {
        const tone=roll()<.71?'#fffefb':'#ffd9df', a=roll()*6.28;
        for(let i=0;i<5;i++) {
          const t=a+i*1.257;
          oval(x+r*.48*Math.cos(t),y+r*.48*Math.sin(t),r*.54,r*.42,t,tone);
        }
        oval(x,y,.245*r,.245*r,0,'#ce7773');
        for(let i=0;i<6;i++) oval(x+.28*r*Math.cos(i*1.047),y+.28*r*Math.sin(i*1.047),1.6,1.6,0,'#ffd58a');
      }
    },1,1,512);
    mat.map.wrapS=mat.map.wrapT=THREE.ClampToEdgeWrapping;
    mat.map.anisotropy=2;
    mat.alphaTest=.245;
    function spray(base,tip,width,n) {
      const axis=tip.clone().sub(base), length=axis.length();
      axis.normalize();
      const side=axis.clone().cross(Math.abs(axis.y)>.93?V(1,0,0):UP).normalize();
      const phase=roll()*6.28;
      for(let i=0;i<n;i++) {
        const t=(i+.23*roll())/n;
        const dir=side.clone().applyAxisAngle(axis,phase+i*2.4);
        const size=width*(.79+.32*roll());
        const up=dir.clone().multiplyScalar(size*(.22+roll()*.18)).addScaledVector(axis,size*.33);
        up.y+=size*.14;
        const center=base.clone().addScaledVector(axis,t*length).add(up);
        const right=axis.clone().cross(dir).projectOnPlane(up).normalize().multiplyScalar(size*.48);
        leafCard(pile,center,right,up,1.12+.24*roll());
      }
    }
    // 큰 가지 사이에서 위로 뻗는 꽃가지는 밑동부터 이어 그려 어느 각도에서도 끊기지 않게 한다.
    spray.fork=(base,end)=>{
      const center=base.clone().lerp(end,.5), axis=end.clone().sub(base).multiplyScalar(.54);
      const side=axis.clone().cross(Math.abs(axis.y)>.9*axis.length()?V(1,0,0):UP).normalize();
      for(const turn of [0,1.57]) {
        const right=side.clone().applyAxisAngle(axis.clone().normalize(),turn).multiplyScalar(.36);
        leafCard(pile,center,right,axis,1.17);
      }
      spray(base,end,.84,6);
      for (const sign of [-1,1]) {
        const tip=end.clone().addScaledVector(side,sign*(.37+.29*roll()));
        tip.y+=.28+.31*roll();
        spray(center.clone().lerp(end,.4),tip,.81,5);
      }
    };
    spray.finish=()=>{
      const m=new THREE.Mesh(leafMesh(pile),mat);
      m.receiveShadow=true; tree.add(m);
    };
    return spray;
  }
  function specimen(parent, x, z, s, kind) {
    const wildPear = kind === 'wildPear';
    let localSeed = wildPear ? 19477 : 51941;
    const pick = () => (localSeed = localSeed * 16807 % 2147483647) / 2147483647;
    const tree = treeBase(parent, x, H(parent, x, z), z, s, wildPear ? 6.1 : 6.8);
    tree.rotation.y = 0;
    // 돌배나무 광장과 느티나무 마당의 시점에 맞춘 줄기 갈림과 수관 폭.
    const leaves = (wildPear ? [
      [null,'#557d3f','#ba813e'], [null,'#759848','#d4a34c'], [null,'#466837','#a36e3f']
    ] : [
      ['#a3bf65','#476e39','#ab542e'], ['#b6cd75','#659547','#d08735'], ['#9dbb5d','#385e32','#94462e']
    ]).map(colors => seasonalLeaf(...colors));
    const flowers = wildPear ? [springBloom('#fff4ee'), springBloom('#ffdbdf')] : [];
    const spray=wildPear ? wildPearSprays(tree) : null;
    const petals=wildPear ? leafCloud(1,true) : null;
    tree.name = wildPear ? '돌배나무' : '느티나무';
    const bark = C.trunk.clone();
    bark.color.set(wildPear ? '#755441' : '#73675a');
    bark.map = canvasTex((ctx,n) => {
      ctx.fillStyle = '#f0eae1'; ctx.fillRect(0,0,n,n);
      for (let i = 0; i < 340; i++) {
        const u = pick()*n, v = pick()*n, len = (wildPear ? 41 : 16) * pick() + 3;
        ctx.strokeStyle = i%3 ? '#42362570' : '#fffdf288';
        ctx.lineWidth = .8 + pick()*3;
        ctx.beginPath(); ctx.moveTo(u,v);
        ctx.lineTo(u + 2 - pick()*4, v + len*.43); ctx.lineTo(u + 3 - pick()*6, v + len); ctx.stroke();
      }
    }, 1, 1, 128);
    const base = V(0,-.14,0), ankle = wildPear ? V(-.18,.77,.1) : V(.07,.68,.01);
    const fork = wildPear ? V(-.34,1.38,-.05) : V(.19,1.18,-.08);
    limb(tree,base,ankle,.43,bark); limb(tree,ankle,fork,.34,bark);
    for (let i=0; i<6; i++) limb(tree,ankle,radial(i*1.06,.52+.29*pick(),-.015),.127,bark);
    // 낮고 옆으로 굽은 돌배나무와, 밑동 가까이서 여러 줄기가 위로 갈라지는 느티나무.
    const leaders = wildPear ? [
      [[-1.12,2.46,.09],[-1.96,2.95,.45],[-3.41,3.29,.16]],
      [[.66,1.62,.24],[1.92,2.16,-.1],[3.14,2.88,-.52]],
      [[-.56,2.16,-.9],[-.37,2.62,-2.13],[-1.01,3.34,-3.06]],
      [[.12,2.34,.89],[.41,3.32,1.33],[.89,4.46,2.19]],
      [[.36,2.51,-.28],[.29,3.5,-.31],[.78,4.92,-.96]]
    ] : [
      [[-.42,2.64,.29],[-1.26,4.22,.54],[-2.53,5.58,1.01]],
      [[.91,2.93,-.18],[1.86,4.65,-.16],[2.96,5.37,-.71]],
      [[.01,2.97,-.61],[-.42,4.14,-1.61],[-1.28,5.71,-2.39]],
      [[.52,2.39,.68],[.81,3.85,1.53],[1.31,5.18,2.48]],
      [[.04,3.01,.12],[-.28,5.13,.08],[.02,6.54,-.28]]
    ];
    function cluster(p, w, h, mat, geom = TG.blob) {
      const flower = flowers.includes(mat);
      const form = flower ? petals : geom===TG.tuft ? TG.foliage : TG.sprig;
      const m = new THREE.Mesh(form,foliageMaterial(mat,flower?'flower':'leaf'));
      m.position.copy(p); m.scale.set(w,h,w*(.64+.5*pick()));
      m.rotation.set(.42*(pick()-.5),pick()*6.28,.51*(pick()-.5));
      m.receiveShadow = true; m.castShadow = w > .28;
      tree.add(m);
    }
    for (const [index, points] of leaders.entries()) {
      const [a,b,c] = points.map(p => V(...p));
      const root = index===1 ? ankle.clone().lerp(fork,.46) : fork;
      const radius = (wildPear ? .19 : .20) * (index<2 ? 1.12 : .8);
      limb(tree,root,a,radius,bark); limb(tree,a,b,radius*.72,bark); limb(tree,b,c,radius*.48,bark);
      const angle = Math.atan2(c.z,c.x);
      spray?.(a.clone().lerp(b,.35),b,.75,6);
      spray?.(b,c,1.02,12);
      if (spray) {
        // 위에서 보이는 수관 안쪽과 옆 가지 사이에 짧고 긴 꽃가지가 번갈아 겹친다.
        for (let i=0;i<7;i++) {
          const base=b.clone().lerp(c,(i%4)*.28);
          const az=angle+1.78*i+.53*index;
          const shoot=base.clone().add(radial(az,.86+.43*Math.cos(i*3.63),1.18+.38*Math.sin(i+index)));
          spray.fork(base,shoot);
        }
      }
      for (let j=-1; j<=1; j++) {
        const side = angle + j*1.36 + .38*(pick()-.5);
        const start = j===0 ? c : b.clone().lerp(c,.12+.52*pick());
        const elbow = start.clone().add(radial(side,.51+.5*pick(),.18+.57*pick()));
        const end = elbow.clone().add(radial(side + .72*(pick()-.5),.46+.45*pick(),.36+.47*pick()));
        limb(tree,start,elbow,.064,bark); limb(tree,elbow,end,.041,bark);
        spray?.(start,elbow,.84,6);
        spray?.(elbow,end,.77,6);
        for (const sign of [-1,1]) {
          const dir = side + sign*(.91+.64*pick());
          const mid = end.clone().add(radial(dir,.29+.37*pick(),.04+.31*pick()));
          const tip = mid.clone().add(radial(dir+sign*.57,.25+.24*pick(),.19+.48*pick()));
          limb(tree,end,mid,.028,bark); limb(tree,mid,tip,.018,bark);
          spray?.(end,mid,.67,3);
          spray?.(mid,tip,.66,3);
          for (let k=0; k<3; k++) {
            const start = mid.clone().lerp(tip,.19+k*.28);
            const elbow = start.clone().add(radial(dir+k*2.4,.36,.29+.15*Math.cos(index+k)));
            limb(tree,start,elbow,.012,bark);
            const spur=elbow.clone().add(radial(dir+k*2.4-.4,.22,.16));
            limb(tree,elbow,spur,.006,bark);
            spray?.(start,elbow,.55,2);
            spray?.(elbow,spur,.43,1);
          }
          const w = (wildPear ? .79 : .98) * (.85 + .34*pick());
          const tone = leaves[(index+j+2+(sign>0 ? 1 : 0))%3];
          cluster(tip,1.12*w,w*.77,tone,TG.tuft);
          cluster(mid,.8*w,.52*w,tone);
          for (const d of [-1,1]) {
            const angle = dir+d*.99;
            const bud = tip.clone().add(radial(angle,w*.85,.35*(pick()-.22)));
            limb(tree,tip,bud,.012,bark);
            spray?.(tip,bud,.58,2);
            cluster(bud,.51*w,.29*w,tone);
            cluster(bud.clone().add(radial(angle,.38*w,.13)),.24*w,.15*w,leaves[pick()<.6 ? 0 : 1]);
            if (wildPear) {
              for (let f=0; f<7; f++) {
                const flower = mid.clone().lerp(bud,.28+f*.125).add(radial(f*2.4,.13,.16*Math.sin(f*2)));
                cluster(flower,.15,.135,flowers[f%3===0?1:0]);
              }
            }
          }
        }
      }
    }
    spray?.finish();
    return tree;
  }
  function halo(parent,x,y,z,size) {
    const gl = new THREE.Sprite(glowMat);
    gl.scale.setScalar(size); gl.position.set(x,y,z);
    gl.visible = false; parent.add(gl); R.glows.push(gl);
  }
  function lampPost(parent, x, z, h = 0.7) {
    box(0.12, h, 0.12, C.dark, x, h / 2, z, parent);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.13,.086,.21,6),C.lamp);
    b.position.set(x,h+.105,z); parent.add(b);
    const lid = new THREE.Mesh(new THREE.ConeGeometry(.165,.105,6),C.dark);
    lid.position.set(x,h+.256,z); parent.add(shade(lid));
    halo(parent,x,h+.11,z,1.04);
  }
  // 눈을 처음 선택할 때만 표면을 만들고, 부지별로 하나의 메시로 합친다.
  const snowBeds = [];
  function snowLayer(parent, w, d, x, y, z, depth, height = () => 0) {
    snowBeds.push({ parent, w, d, x, y, z, depth, height });
  }
  const drift = (x,z) => Math.sin(x*1.27 + Math.sin(z*2.7)) * Math.cos(z*1.16-x*.5)
    + .36*Math.cos(x*4.7+z*2.4) * Math.sin(z*6.21-x*2.7);
  // 반복되는 격자 대신 긴 바람 자국과 작은 눈더미를 다른 간격으로 섞는다.
  const snowFade = THREE.MathUtils.smoothstep;
  const snowRidge = x => Math.exp(-x*x);
  function snowField(place, cx, cz) {
    return (u,v) => {
      const x = u+cx, z = v+cz;
      if (place === 's1941') {
        const lane = x-driveX(z)-.24*Math.sin(z*.47);
        const road = snowFade(Math.max(z-roadZ(x)+2.55,x-fieldX(z)), -.52,.44);
        const passage = snowFade(z,-10,-6);
        const wheels = snowRidge((Math.abs(lane)-.84)/.37)*snowFade(z,-3,7);
        const pack = 1-snowFade(Math.abs(lane),.39,1.93);
        const depth = .046*drift(x*.41,z*.4) + .055*snowRidge((Math.abs(lane)-2.34)/.84)
          - passage*(.045*pack+.07*wheels);
        // 농로보다 낮은 물길 위로 마당 적설면이 뻗지 않게 한다.
        const [center,half]=creekSection(x);
        return depth*(1-road)-.24*road-1.42*(1-snowFade(Math.abs(z-center)-half,.1,.75));
      }
      // 돌배나무 마당부터 자작나무 길까지는 다져진 눈, 양쪽 덤불엔 두터운 둑.
      const a = (x+12.1)*Math.cos(.37)+(z-1.6)*Math.sin(.37);
      const b = (z-1.6)*Math.cos(.37)-(x+12.1)*Math.sin(.37);
      const walk = Math.abs(b-birchLane);
      const path = 1-snowFade(a,6.7,8.2), yard = snowFade(a,-8,-3)*(1-snowFade(a,9,13));
      const bank = yard*snowRidge((b+5.2)/.96) + path*snowRidge((walk-1.76)/.68);
      const packed = .072*path*(1-snowFade(walk,.24,1.44)) + .103*yard*snowRidge((b+3.64)/.81);
      const drive = Math.abs(z+9.2+.79*x+.44*Math.sin(x*.56));
      const tyre = snowFade(x,5,10)*snowRidge((drive-.81)/.4);
      // 돌계단 아래와 현관 입구는 밟힌 눈이 얇아져 맨 아랫단이 드러난다.
      const foot=snowFade(a,lawnEnd-.1,lawnEnd+.45)*(1-snowFade(a,11.26,12.2))*
        (1-snowFade(Math.abs(b-stoneLip-1.14),.83,1.3));
      const porch=snowFade(a,14.56,15.3)*(1-snowFade(a,16.68,17.4))*snowRidge((b+16.38)/.98);
      return .053*drift(.46*x,.48*z) + .112*bank - packed - .144*tyre - .072*(foot+porch);
    };
  }
  // 압설 자국은 같은 눈 격자 위의 삼각형에 투영한다. 발볼과 뒤꿈치의 간격, 방향, 깊이를 달리한다.
  function snowPrints(plot, layer, matrix, w,d,x,y,z,xs,zs,start) {
    const {vertices,tracks,alpha,steps} = layer;
    const field = w*d > 700, lines = [];
    const yard = (u,v) => [u*Math.cos(.37)-v*Math.sin(.37)-12.1,u*Math.sin(.37)+v*Math.cos(.37)+1.6];
    if (field && plot.userData.place === 'forest') {
      lines.push([yard(-24.27,birchLane),yard(8.2,birchLane)],
        [yard(arborX,arborZ+2.45),yard(-8.47,-10.91),yard(-3.08,-8.63),yard(1.44,-6.54),yard(1.44,-3.56),yard(-1.52,-3.51)],
        [[10.1,-15.82],yard(13.42,-17.68),yard(10.99,stoneLip+1.14)],
        [yard(lawnEnd,stoneLip+1.14),yard(8.24,-14.54),yard(8.53,-10.26),yard(8.39,-7.25)]);
    } else if (field) lines.push([[driveX(23),23],[driveX(13),13],[-4.49,2],[-5.46,-8.1]]);
    else if (plot.userData.place === 's1941' && y < 1 && d > 11 && w > 10)
      lines.push([[-5.34,-9.6],[-5.03,-17.8],[-2.25,-18.5]]);
    else if (plot.userData.place === 'spaceon' && y < .1 && d > 10 && w > 10)
      lines.push([[-6.9,1.45],[-2.73,.86],[1.68,.05]]);
    if (!lines.length) return;
    const stride = xs.length;
    function height(u,v) {
      const a = (u-x-xs[4][0])/(xs[5][0]-xs[4][0]);
      const b = (v-z-zs[4][0])/(zs[5][0]-zs[4][0]);
      const i = Math.floor(a), j = Math.floor(b), du = a-i, dv = b-j;
      if (i<0 || j<0 || i>=stride-9 || j>=zs.length-9) return -1;
      const n = (start+(j+4)*stride+i+4)*3+1;
      const p = vertices[n+3], q = vertices[n+stride*3];
      return du+dv<1 ? (1-du-dv)*vertices[n]+du*p+dv*q :
        (du+dv-1)*vertices[n+stride*3+3]+(1-dv)*p+(1-du)*q;
    }
    const pt = new THREE.Vector3();
    for (const route of lines) {
      let k=0;
      for (let r=1;r<route.length;r++) {
        const [u0,v0]=route[r-1], [u1,v1]=route[r];
        const angle = Math.atan2(v1-v0,u1-u0), len = Math.hypot(u1-u0,v1-v0);
        for (let t=.26;t<len;t+=.585+.052*Math.sin(k*3.8)) {
          const side=++k%2?1:-1, offset=.115*side+.09*Math.sin(k*.4);
          const u=u0+t*Math.cos(angle)-offset*Math.sin(angle);
          const v=v0+t*Math.sin(angle)+offset*Math.cos(angle);
          const a=angle+.17*side+.1*Math.sin(k*5), c=Math.cos(a), s=Math.sin(a);
          const level=field && plot.userData.place==='forest' ? forestLevel(u,v) : 0;
          if (height(u,v) < y+level+.045) continue;
          for (const [mid,len,rad] of [[.046,.093,.061],[-.081,.046,.045]]) {
            const n = tracks.length/3;
            for(let i=-1;i<10;i++) {
              const h = mid+(i<0?0:len*Math.cos(i*Math.PI/5)), l = i<0?0:rad*Math.sin(i*Math.PI/5);
              const X=u+c*h-s*l,Z=v+s*h+c*l;
              pt.set(X,0,Z).applyMatrix4(matrix);
              tracks.push(pt.x,height(X,Z)+.003,pt.z);
              alpha.push(1,1,1,i<0?.62:.065);
              if(i>=0) steps.push(n,n+1+(i+1)%10,n+1+i);
            }
          }
        }
      }
    }
  }
  function buildSnow() {
    if (!snowBeds.length) return;
    const layers = new Map(), p = new THREE.Vector3();
    // 가장자리의 단면을 둥글게 말고 아래쪽은 원래 표면과 만나게 한다.
    function section(span, depth, pitch) {
      const radius = Math.min(span*.32, depth*.72);
      const edge = [[-.18,-.035], [.23,.31], [.19,.62], [-.18,.91], [-1,1]];
      const rim = edge.map(([u,h]) => [span/2+u*radius,h]);
      const count = 2*Math.ceil((span/2-radius)/pitch);
      const row = rim.map(([u,h]) => [-u,h]);
      for (let i=1; i<count; i++) row.push([(span-2*radius)*(i/count-.5),1]);
      return row.concat(rim.reverse());
    }
    for (const { parent, w, d, x, y, z, depth, height } of snowBeds) {
      let plot = parent;
      while (!plot.userData.place) plot = plot.parent;
      if (!layers.has(plot)) layers.set(plot, { vertices: [], indices: [], colors:[], uv:[], tracks:[], alpha:[], steps:[] });
      const { vertices, indices, colors, uv } = layers.get(plot), start=vertices.length/3;
      parent.updateWorldMatrix(true, false);
      const matrix = plot.matrixWorld.clone().invert().multiply(parent.matrixWorld);
      const field=w*d>700, terrace = w>3 && d>2 && y<1;
      const pitch = field ? .353 : terrace ? .146 : w*d > 5 ? .232 : .171;
      const xs = section(w,depth,pitch), zs = section(d,depth,pitch), stride = xs.length;
      for (let j=0; j<zs.length; j++) for (let i=0; i<stride; i++) {
        const [u,hu] = xs[i], [v,hv] = zs[j], lip = Math.min(hu,hv);
        const X=x+u, Z=z+v, h=height(u,v);
        const ripple = drift(X+y,Z)*.146 + .043*Math.sin(8*u-6*v);
        const du = Math.sign(u)*(1-hu)*depth*.7*ripple;
        const dv = Math.sign(v)*(1-hv)*depth*.7*ripple;
        // 완만한 지붕에 쌓인 눈은 경사가 급해질수록 얇아지고 처마에는 덩어리가 남는다.
        const slope = y>1 ? Math.hypot(height(u+.06,v)-h,height(u,v+.06)-h)/.06 : 0;
        const cover = 1-.53*snowFade(slope,.16,1.23);
        const thaw = (terrace || field) ? .078*snowFade(drift(X*1.82,Z*1.95),.55,1.18) : 0;
        const rise = depth * lip * cover * (1+ripple) - thaw*Math.max(0,lip);
        p.set(X+du,y+h+rise,Z+dv).applyMatrix4(matrix);
        if (field && plot.userData.place==='forest') p.y+=forestLevel(p.x,p.z);
        const thin = field || terrace ? 1-snowFade(h+rise,.006,depth*.88) : 0;
        const tone = .94+.056*ripple+.051*drift(p.x*.73,p.z*.67)-.165*(1-lip);
        colors.push(tone-.38*thin,tone-.328*thin,tone-.266*thin);
        uv.push(p.x*.72,p.z*.72);
        const n = vertices.length/3;
        vertices.push(p.x,p.y,p.z);
        if (i && j) indices.push(n-stride-1,n-1,n-stride,n-stride,n-1,n);
      }
      if (field || terrace) snowPrints(plot,layers.get(plot),matrix,w,d,x,y,z,xs,zs,start);
    }
    const powder = C.snow.clone();
    powder.vertexColors = true;
    powder.map = canvasTex((ctx,n) => {
      ctx.fillStyle='#fafcff'; ctx.fillRect(0,0,n,n);
      flecks(ctx,n,3100,.86);
    },1,1,128);
    const printMat = new THREE.MeshBasicMaterial({color:'#52677f',vertexColors:true,transparent:true,
      depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    leafCycle.set(powder,{snow:'#f2f6ff'});
    leafCycle.set(printMat,{snow:'#52677f'});
    for (const [plot,{vertices,indices,colors,uv,tracks,alpha,steps}] of layers) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(indices); geo.computeVertexNormals();
      plot.add(shade(new THREE.Mesh(geo,powder)));
      if (steps.length) {
        const footprints=new THREE.BufferGeometry();
        footprints.setAttribute('position',new THREE.Float32BufferAttribute(tracks,3));
        footprints.setAttribute('color',new THREE.Float32BufferAttribute(alpha,4));
        footprints.setIndex(steps);
        plot.add(new THREE.Mesh(footprints,printMat));
      }
    }
    snowBeds.length = 0;
  }
  function plot(name, w, d, topKind, x = 0, z = 0) {
    const g = new THREE.Group(); g.position.x = PLOTS[name]; g.userData.place = name; scene.add(g); R.plots.push(g);
    const top = groundMat(topKind);
    if (name==='s1941') suwonYard(g,top);
    else {
      const base = name==='forest' ? forestBase(w,d,x,z) : new THREE.BoxGeometry(w,2,d);
      const slab = new THREE.Mesh(base, [C.soil, C.soil, top, C.soil, C.soil, C.soil]);
      terrainUV(slab.geometry, w, d, top);
      slab.position.set(x, -1, z); slab.receiveShadow = true; g.add(slab);
    }
    if (topKind === 'grass') snowLayer(g, w, d, x, 0, z, name === 'forest' ? .155 : .108, snowField(name, x, z));
    return g;
  }
  function mound(parent, x, z, rx, ry, rz) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), groundMat('hill'));
    m.scale.set(rx, ry, rz); m.position.set(x, -ry * 0.25, z); m.receiveShadow = true; parent.add(m);
    (parent.userData.mounds ||= []).push([x, z, rx, ry, rz]);
  }
  // 언덕 위에 놓이는 나무의 바닥 높이 (구 근사, 면이 각진 만큼 살짝 묻히게)
  function H(parent, x, z) {
    let y = 0;
    for (const [mx, mz, rx, ry, rz] of parent.userData.mounds || []) {
      const k = 1 - ((x - mx) / rx) ** 2 - ((z - mz) / rz) ** 2;
      if (k > 0) y = Math.max(y, ry * Math.sqrt(k) * 0.9 - ry * 0.25);
    }
    return y>0 ? Math.max(0,y-.3) : parent.userData.place==='forest' ? forestLevel(x,z) : 0;
  }
  function pointLight(parent, x, y, z, power = 20, color = '#ffd39a', reach = 12) {
    const l = new THREE.PointLight(color, 0, reach, 2); l.userData.power = power; l.position.set(x, y, z); parent.add(l); R.points.push(l);
  }
  // ---------- 재질 (사진 판독) ----------
  // 캔버스 무늬: 가로 판재(FOREST 외벽), 세로 판재(담), 벽돌(SPACE ON 마당), 돌판(1941 테라스), 개비온
  function canvasTex(draw, rx = 1, ry = 1, size = 128) {
    const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
  }
  const boards = (base, line, vertical) => (g, n) => {
    g.fillStyle = base; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 72; i++) {
      g.fillStyle = grain() < .5 ? '#361a1118' : '#ffe7be0c';
      if (vertical) g.fillRect(grain()*n, grain()*n, 1, n*.85);
      else g.fillRect(grain()*n, grain()*n, n*.85, 1);
    }
    g.fillStyle = line; if (vertical) g.fillRect(n - 6, 0, 6, n); else g.fillRect(0, n - 7, n, 7);
    g.fillStyle = 'rgba(255,255,255,.06)'; if (vertical) g.fillRect(0, 0, 4, n); else g.fillRect(0, 0, n, 4);
  };
  const cedar = '#854832';
  const sidingWall = new THREE.MeshStandardMaterial({ map: canvasTex(boards(cedar, 'rgba(40,12,6,.45)'), 1, 11), roughness: 0.85 });
  const sidingCap = new THREE.MeshStandardMaterial({ map: canvasTex(boards(cedar, 'rgba(40,12,6,.45)'), 1, 3.6), roughness: 0.85 });
  const W = {
    woodFrame: M('#5a3a26'),            // 1941 짙은 갈색 목재 창틀·기둥
    white: M('#f4f2ee'),                // 흰 창틀(FOREST, 노란 건물, SPACE ON 노란 건물)
    dark: M('#34302d'),                 // 1941 큰 유리면의 검은 틀
    corridor: M('#a1502f'),             // SPACE ON 창가 목재(붉은 갈색)
    door: M('#4a3326'),
    hedge: M('#3f5a3a'),
    planks: M('#86513a'),               // 1941 별채 앞 가로 판재 담
    redwood: M('#bc5a32'),              // FOREST 퍼걸러, 붉은 목재
    picnic: M('#7d6a58'),
    chiminea: M('#c8312a')
  };
  const stonePavers = canvasTex((g, n) => {
    g.fillStyle = '#cfcfca'; g.fillRect(0, 0, n, n);
    const s = n / 4;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = `rgba(${grain() < .5 ? '255,255,255' : '90,90,85'},${grain() * 0.1})`; g.fillRect(x * s + 1, y * s + 1, s - 2, s - 2); }
    g.fillStyle = 'rgba(120,120,115,.55)'; for (let i = 0; i <= 4; i++) { g.fillRect(i * s - 1, 0, 2, n); g.fillRect(0, i * s - 1, n, 2); }
  }, 6, 2);
  const gabion = new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTex((g, n) => {
    g.fillStyle = '#7d8286'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 260; i++) { const v = 95 + grain() * 80 | 0; g.fillStyle = `rgb(${v},${v + 4},${v + 8})`; g.beginPath(); g.arc(grain() * n, grain() * n, 3 + grain() * 5, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(40,40,40,.35)'; g.lineWidth = 1; for (let i = 0; i <= n; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, n); g.moveTo(0, i); g.lineTo(n, i); g.stroke(); }
  }, 6, 1) });

  // 면에 붙는 것: 유리(틀 있음/없음), 문, 판재. side = 'front'(+z) | 'back'(-z) | 'left'(-x) | 'right'(+x), u = 면 중심에서의 거리
  function onFace(g, w, d, side, u, y, ww, wh, t, mat, off, du = 0, dy = 0) {
    const s = side === 'left' || side === 'right';
    const m = new THREE.Mesh(new THREE.BoxGeometry(s ? t : ww, wh, s ? ww : t), mat);
    const uu = u + du;
    if (side === 'front') m.position.set(uu, y + dy, d / 2 + off);
    if (side === 'back') m.position.set(uu, y + dy, -d / 2 - off);
    if (side === 'right') m.position.set(w / 2 + off, y + dy, uu);
    if (side === 'left') m.position.set(-w / 2 - off, y + dy, uu);
    g.add(m); return m;
  }
  // 창 하나: [side, u, y, 너비, 높이, 틀 재질, 가로 칸, 세로 칸]. 틀이 없으면 유리만
  // 테라스와 회랑의 목재는 길이 방향으로 결을 낸다. 나무 배치 난수와 독립적이다.
  function joinery(color, upright = true) {
    const map = canvasTex((ctx,n) => {
      ctx.fillStyle='#f4ece1'; ctx.fillRect(0,0,n,n);
      if(!upright){ ctx.translate(n,0); ctx.rotate(Math.PI*.5); }
      for(let i=0;i<135;i++) {
        const x=i*n/135;
        ctx.strokeStyle=i%3 ? '#73463424' : '#fffaf142'; ctx.lineWidth=.65+Math.cos(i*7)*.36;
        ctx.beginPath(); ctx.moveTo(x,0); ctx.bezierCurveTo(x+Math.cos(i*.17)*4,86,x+Math.sin(i*.18)*5,167,x,n); ctx.stroke();
      }
    },1,1,256);
    return M(color,{map,roughness:.74});
  }
  const gasket = M('#463831');
  function pane(g, w, d, [side, u, y, ww, wh, fr, cols = 1, rows = 1, profile]) {
    const face = (width, height, mat, offset, dx = 0, dy = 0, depth = .052) => {
      const m = onFace(g, w, d, side, u, y, width, height, depth, mat, offset, dx, dy);
      m.receiveShadow = true;
    };
    face(ww, wh, C.glass, .032);
    if (!fr) return;
    const slim = profile === 'forest';
    // 평창은 흰 격자와 창짝이 만나는 선을 구분한다. 폭은 forest-deck-05와 pf-fo-summer 사진 비례.
    const f = slim ? .038 : Math.min(.083, ww * .085, wh * .1);
    const bar = slim ? .014 : cols >= 4 ? .032 : .048, center = slim ? .032 : .063;
    const offset = slim ? .036 : .077, depth = slim ? .072 : .11;
    const gridDepth = slim ? .012 : .052;
    for (const sign of [-1,1]) {
      face(f, wh, fr, offset, sign * (ww + f) / 2, 0, depth);
      face(ww + 2*f, f, fr, offset, 0, sign * (wh + f) / 2, depth);
    }
    if (!slim) {
      // 바깥 창틀과 유리 사이, 창짝 가장자리에 얇은 고무 패킹.
      for(const side of [-1,1]) {
        face(.016,wh,gasket,.066,side*(ww-.016)/2,0,.012);
        face(ww-.032,.016,gasket,.066,0,side*(wh-.016)/2,.012);
      }
    }
    if (y - wh / 2 > .72) face(ww + 2*f + (slim ? .036 : .07), slim ? .026 : .052, fr, slim ? .05 : .1, 0, -wh/2 - f, slim ? .10 : .19);
    for (let i = 1; i < cols; i++) face(i === cols/2 && cols >= 4 ? center : bar, wh, fr, slim ? .061 : .084, -ww / 2 + i * ww / cols, 0, gridDepth);
    for (let j = 1; j < rows; j++) face(ww, bar, fr, slim ? .059 : .078, 0, -wh / 2 + j * wh / rows, gridDepth);
  }
  const windows = (g, w, d, list) => list.forEach(p => pane(g, w, d, p));

  // ---------- 세 공간 (기존 배치: 국토교통부 브이월드 항공사진·건물 정보, 카카오맵 참고. 북쪽이 화면 위) ----------
  const strip = (parent, w, d, x, z, rot, mat, y = 0.03) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.rotation.z = rot;
    terrainUV(m.geometry, w, d, mat);
    m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m;
  };
  // 판(가로 w, 세로 d) 바깥을 잘라내는 재질 (계절·시간에 따라 바뀌지 않는 재질에만 사용)
  function clipper(name, w, d, offset = 0) {
    const cx = PLOTS[name]+offset;
    const planes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -(cx - w / 2)), new THREE.Plane(new THREE.Vector3(-1, 0, 0), cx + w / 2),
      new THREE.Plane(new THREE.Vector3(0, 0, 1), d / 2), new THREE.Plane(new THREE.Vector3(0, 0, -1), d / 2)];
    return (m) => { const c = m.clone(); c.clippingPlanes = planes; return c; };
  }
  const roadMat = Object.assign(M('#9d9a94'), { name: 'road' }), waterMat = new THREE.MeshStandardMaterial({ color: '#7d98a0', roughness: 0.35, name: 'water' });
  const flatMat = (map, rx, ry) => { const t = map.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); };
  function picnic(parent, x, z, rot = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
    for (let i = -2; i <= 2; i++) box(1.9,.064,.14,W.picnic,0,.76,.15*i,g);
    snowLayer(g,1.91,.75,0,.792,0,.15);
    for (const s of [-1,1]) {
      snowLayer(g,1.91,.31,0,.482,.66*s,.104);
      for (const dz of [-.08,.08]) box(1.9,.064,.15,W.picnic,0,.45,.66*s+dz,g);
      box(.09,.1,1.59,W.picnic,.69*s,.37,0,g);
      for (const z of [-1,1]) box(.085,.88,.09,W.picnic,.69*s,.37,.39*z,g).rotation.x = -.55*z;
    }
  }
  // 고양이와 조명은 독립적으로 남기고 정적인 창살, 기와, 수목은 재질과 형상별로 한 번씩 그린다.
  function batchPlot(plot) {
    const groups = new Map();
    plot.updateWorldMatrix(true, true);
    const inverse = plot.matrixWorld.clone().invert();
    plot.traverse(m => {
      if (!m.isMesh || m.isInstancedMesh || Array.isArray(m.material) || (m.material.transparent && m.material !== blobMat && m.material !== contactMat) ||
          m.material.map === shingles || !m.visible) return;
      const geom = m.geometry, p = geom.parameters;
      const matrix = new THREE.Matrix4().multiplyMatrices(inverse,m.matrixWorld);
      let key = geom.uuid, shape = geom;
      if (geom.type === 'PlaneGeometry' && (m.material === contactMat || m.material === blobMat)) {
        key = 'contact'; shape = unitPlane; matrix.scale(V(p.width, p.height, 1));
      } else if (geom.type === 'BoxGeometry' && p.widthSegments === 1 && p.heightSegments === 1 && p.depthSegments === 1) {
        key = 'box'; shape = unitBox; matrix.scale(V(p.width, p.height, p.depth));
      } else if (geom.type === 'CylinderGeometry' && p.radiusTop === p.radiusBottom && p.thetaLength === 2 * Math.PI && !p.openEnded) {
        key = 'rod'; shape = unitRod; matrix.scale(V(p.radiusTop, p.height, p.radiusTop));
      }
      key += '/' + m.material.id + '/' + m.castShadow + '/' + m.receiveShadow + '/' + m.renderOrder;
      if (!groups.has(key)) groups.set(key, { shape, items: [] });
      groups.get(key).items.push({ m, matrix });
    });
    for (const { shape, items } of groups.values()) {
      if (items.length < 2) continue;
      const {m} = items[0], mesh = new THREE.InstancedMesh(shape, m.material, items.length);
      mesh.castShadow = m.castShadow; mesh.receiveShadow = m.receiveShadow; mesh.renderOrder = m.renderOrder;
      items.forEach(({m, matrix}, i) => { mesh.setMatrixAt(i, matrix); m.removeFromParent(); });
      plot.add(mesh);
    }
  }
  const unitBox = new THREE.BoxGeometry(), unitPlane = new THREE.PlaneGeometry(), unitRod = new THREE.CylinderGeometry(1,1,1,10);
  // Mapzen Terrain Tiles (2026-12-13), https://elevation-tiles-prod.s3.amazonaws.com/terrarium/13/6986/3179.png
  // https://github.com/tilezen/joerd/blob/master/docs/attribution.md
  const suwonGrid = [
    [48,45,43,42,41,38,34,29,26,24,22,18,16,14,13,12,11,9,6,3,2,1,1,1,1,2,2,4,5,5,8,10,11],
    [51,48,47,46,45,41,38,35,31,27,24,19,16,13,12,12,11,8,5,2,1,1,1,1,1,2,2,3,4,4,6,9,10],
    [54,53,53,51,50,47,44,42,38,33,29,24,19,14,12,13,11,7,4,1,0,0,0,0,1,1,2,3,3,4,6,9,10],
    [56,57,57,55,53,52,49,47,43,39,35,30,24,18,16,15,12,8,5,1,0,-1,-1,0,0,1,1,3,2,3,6,9,10],
    [57,59,59,56,53,52,50,47,45,42,39,35,30,24,22,18,15,11,7,3,1,-1,-1,0,0,1,1,2,2,2,5,8,10],
    [58,60,60,56,52,50,48,46,45,43,41,38,34,29,26,22,18,14,8,3,0,-1,-1,-1,-1,0,0,1,1,2,5,8,9],
    [57,59,59,54,50,47,45,45,44,42,41,38,34,31,27,23,19,16,10,3,-1,-3,-2,-2,-2,-1,0,1,1,3,5,8,9],
    [55,57,56,53,49,45,43,42,41,40,38,35,31,28,25,21,17,15,11,4,-2,-4,-4,-3,-2,-1,-1,0,1,2,5,7,8],
    [50,54,55,53,49,45,42,39,38,37,35,33,29,26,23,19,15,14,10,5,-1,-4,-5,-4,-3,-2,-1,-1,0,2,4,6,7],
    [46,50,51,50,48,44,40,36,34,34,33,30,28,24,21,17,15,14,11,6,1,-3,-5,-5,-3,-3,-2,-1,0,1,3,5,6],
    [42,45,47,46,46,43,37,32,31,31,30,28,26,23,20,17,15,13,11,7,3,-2,-4,-5,-4,-3,-3,-2,-1,1,1,3,5],
    [37,41,42,42,41,40,34,30,29,28,26,25,23,21,19,15,13,11,10,7,3,-2,-5,-6,-5,-4,-3,-2,-2,-1,0,2,5],
    [32,36,36,36,36,35,31,27,26,25,23,22,21,20,18,13,9,8,7,4,1,-3,-6,-6,-5,-5,-4,-3,-3,-3,-1,1,3],
    [27,29,29,30,31,30,27,25,24,23,21,20,20,20,15,10,5,3,2,0,-2,-4,-6,-7,-7,-5,-5,-5,-4,-4,-3,-1,2],
    [21,22,23,24,25,25,23,22,21,20,19,18,18,18,13,7,2,-1,-2,-3,-4,-5,-6,-8,-8,-7,-6,-5,-5,-4,-4,-2,0],
    [16,18,19,19,21,21,20,18,18,17,16,16,15,14,10,5,0,-2,-4,-4,-5,-6,-7,-8,-8,-8,-7,-6,-5,-4,-4,-2,0],
    [14,15,17,18,17,16,14,13,13,13,14,13,12,10,8,4,0,-2,-4,-5,-5,-7,-7,-8,-8,-8,-8,-7,-6,-5,-4,-2,0],
    [13,14,16,17,15,12,10,10,10,10,11,10,9,7,5,3,0,-3,-4,-5,-6,-7,-7,-8,-8,-8,-8,-7,-7,-6,-5,-3,-1],
    [16,17,18,19,16,12,9,7,8,9,9,7,6,4,3,2,-1,-3,-4,-6,-6,-6,-7,-8,-8,-9,-8,-7,-7,-6,-5,-3,-2],
    [22,23,24,24,20,15,10,7,8,8,7,4,1,1,1,-1,-2,-4,-6,-7,-6,-5,-6,-8,-10,-9,-8,-8,-8,-6,-5,-4,-2],
    [30,30,31,29,24,18,13,9,9,8,5,1,-1,0,-1,-2,-3,-4,-6,-7,-7,-7,-6,-9,-10,-10,-9,-8,-8,-7,-6,-5,-3],
    [40,39,38,34,27,22,17,13,11,9,5,1,-2,-1,-1,-2,-3,-4,-6,-7,-8,-9,-8,-9,-10,-10,-10,-8,-8,-7,-6,-5,-4],
    [49,48,44,38,31,26,22,18,14,12,8,4,1,0,0,-1,-2,-4,-6,-7,-9,-10,-10,-9,-10,-10,-9,-8,-8,-7,-6,-5,-5],
    [55,53,48,41,35,30,26,21,17,14,12,8,4,2,1,1,-1,-3,-6,-8,-10,-10,-10,-9,-10,-10,-9,-8,-8,-8,-6,-5,-4],
    [58,55,49,42,36,31,28,23,20,17,14,10,6,4,2,1,-1,-4,-7,-10,-11,-11,-10,-11,-10,-10,-10,-9,-8,-8,-6,-5,-4],
    [57,54,48,41,35,31,28,23,20,17,14,11,7,4,0,-2,-3,-5,-7,-10,-11,-11,-12,-12,-12,-11,-10,-9,-9,-8,-7,-6,-5],
    [54,51,47,40,34,28,25,21,18,14,11,8,5,2,-1,-3,-4,-6,-7,-9,-10,-12,-13,-13,-13,-13,-12,-11,-9,-9,-8,-8,-6],
    [52,49,45,39,32,25,22,18,15,11,8,4,1,0,-2,-4,-5,-6,-6,-7,-10,-12,-13,-14,-14,-14,-14,-13,-11,-10,-9,-8,-7],
    [51,47,43,37,31,24,20,16,13,10,6,2,-1,-2,-4,-6,-6,-6,-6,-7,-9,-11,-13,-13,-14,-14,-14,-13,-12,-10,-9,-8,-7],
    [48,46,42,37,31,25,21,15,13,11,6,1,-1,-2,-4,-6,-7,-7,-7,-7,-9,-11,-12,-12,-13,-14,-14,-13,-12,-10,-9,-8,-7],
    [46,45,42,38,34,29,23,17,15,12,8,3,1,0,-3,-7,-9,-9,-9,-9,-10,-11,-11,-11,-12,-13,-13,-13,-12,-11,-9,-8,-8],
    [46,44,44,42,39,34,28,21,17,13,9,5,2,0,-4,-7,-10,-11,-11,-13,-13,-13,-12,-12,-12,-13,-13,-13,-13,-11,-10,-8,-7],
    [49,48,47,46,44,38,30,23,17,13,9,4,1,-2,-5,-9,-11,-12,-13,-14,-15,-14,-13,-12,-12,-13,-13,-13,-12,-11,-10,-8,-5]
  ];
  const suwonCrest = [29,27,23,20,20,17,12,7,6,7,8,8,10,14,17,19,20,21,25,28,31,29,25,21,18,16,13,10,10,10,13,18,22,26,28,30,29,29,27,27,26,24,20,20,21,20,19,18,17,17,17,14,12,11,11,12,12,10,7,3,-2,-5,-6,-7,-8,-7,-8,-9,-7,-3,2,8,13,16,20,23,24,26,27,25,25,26,28,28,28,27,32,34,36,36,34,33,36,39,41,44,47,49,48,46,42,38,37,37,39,40,41,41,44,46,47,46,44,43,44,45,46,46,48,50,52,52,51,51,49,48,48,49,49,48,47,44,42,37,33,30,28,26,26,31,36,36,33,31];
  // 제공된 항공사진에서 A동 지붕을 기준으로 읽은 농로 중심선. x는 동쪽, z는 남쪽이다.
  const farmRoad = [[-65,29.8],[-50,31.6],[-46.9,31.85],[-38.9,31.85],[-35.4,30.9],[-33.9,26.85],
    [-31.4,25.8],[-22.7,25.8],[-14.4,27],[32.6,64.4],[38.5,74.4],[49.7,85.7]];
  function roadZ(x) {
    const i=farmRoad.findIndex(p=>p[0]>=x);
    if(i<=0) return farmRoad[i===0?0:farmRoad.length-1][1];
    const [a,b]=farmRoad[i-1], [c,d]=farmRoad[i];
    return b+(d-b)*(x-a)/(c-a);
  }
  // 나무에 가려진 구간은 추정. 입구에서 느티나무 앞까지 완만하게 꺾이고 마당에서 곧아진다.
  const driveX = z => -4.85-.586*Math.max(z-3,0);
  const fieldX = z => 8.28-.322*z;
  function suwonSurface(g,outline,material,y,scale=4) {
    const shape=outline.map(([x,z])=>new THREE.Vector2(x,z));
    const geom=new THREE.BufferGeometry().setFromPoints(outline.map(([x,z])=>V(x,y,z)));
    geom.setAttribute('uv',new THREE.Float32BufferAttribute(outline.flatMap(([x,z])=>[x/scale,z/scale]),2));
    geom.setIndex(THREE.ShapeUtils.triangulateShape(shape,[]).flatMap(([a,b,c])=>[a,c,b]));
    geom.computeVertexNormals();
    const mesh=new THREE.Mesh(geom,material);
    mesh.receiveShadow=true;g.add(mesh);
  }
  function countryLane(g,points,width,material,y) {
    // 이웃한 구간의 법선으로 도로 양끝을 잘라 굽이 안쪽이 겹치거나 벌어지지 않게 한다.
    const path=points.map(p=>new THREE.Vector2(...p));
    const normals=path.slice(1).map((p,i)=>{
      const d=p.clone().sub(path[i]).normalize();
      return new THREE.Vector2(-d.y,d.x);
    });
    const edge=sign=>path.map((p,i)=>{
      const a=normals[i-1]||normals[i], b=normals[i]||a;
      const n=a.clone().add(b).multiplyScalar(sign*width*.5/(1+a.dot(b)));
      return p.clone().add(n).toArray();
    });
    suwonSurface(g,[...edge(1),...edge(-1).reverse()],material,y);
  }
  function suwonYard(g,mat) {
    suwonSurface(g,[[-30,-50],[9,-50],[19.9,-44],[18.6,-32],[fieldX(28),28],[-1.8,37.03],[-14.4,27],
      [-22.7,25.8],[-30,25.8]],mat,0,8);
  }
  // 농로 굽이의 작은 다리를 지나면 물길이 도로 반대편으로 이어진다.
  // x별 중심 z와 남북 단면의 반폭. 풀에 가려진 폭과 깊이는 거리뷰에서 추정했다.
  const creekLine=[[-65,19,1.8],[-51,22.6,1.9],[-42,25.4,1.96],[-36,29,2.06],
    [-33,29.72,1.9],[-23,29.72,1.9],[-16,30.74,2.1],[-13,33.12,2.47],
    [30,67.34,2.47],[36,77.5,2.7],[47,88.6,2.45]];
  function creekSection(x) {
    const i=creekLine.findIndex(p=>p[0]>=x);
    if(i<=0) return [i===0?19:88.6,0];
    const [a,z0,w0]=creekLine[i-1], [b,z1,w1]=creekLine[i], t=(x-a)/(b-a);
    const end=smooth(x,-65,-58)*(1-smooth(x,41,47));
    return [z0+(z1-z0)*t,(w0+(w1-w0)*t)*end];
  }
  function suwonLandscape(g) {
    const canopy=forestCanopy(g);
    const grid=(x,z)=>{
      const u=THREE.MathUtils.clamp((x+6)/20+16,0,31.999);
      const v=THREE.MathUtils.clamp((z+26)/20+16,0,31.999);
      const i=Math.floor(u),j=Math.floor(v);
      const row=r=>suwonGrid[r][i]*(1-u+i)+suwonGrid[r][i+1]*(u-i);
      return row(j)*(1-v+j)+row(j+1)*(v-j);
    };
    // 표고 타일 한 칸보다 작은 절토·성토 경계는 평탄한 대지, 진입로와 농로에 맞춘다.
    const blend=(x,z)=>smooth(Math.max(-x-65,-z-75,x-100,z-90,Math.min(-x-32,19-z),Math.min(-x-48,z-60)),0,36);
    const height=(x,z)=>-.032+blend(x,z)*(grid(x,z)+drift(.096*x,.093*z)*.85);
    const pos=[],shade=[],uv=[],indices=[];
    // 기존 지형 격자 사이에 하상 단면을 넣어 땅과 둑의 가장자리를 공유한다.
    for(let x=-250;x<=250;x+=x>=-65 && x<50?1:5){
      const [center,half]=creekSection(x);
      const rows=[];
      for(let z=-250;z<=10;z+=5)rows.push([z,0]);
      for(let i=1;i<9;i++)rows.push([10+(center-half-10)*i/9,0]);
      for(const [f,depth] of [[-1,0],[-.91,.82],[-.56,1.02],[0,1.24],[.58,1.04],[.92,.81],[1,0]])
        rows.push([center+f*half,depth*Math.min(1,half)]);
      for(let i=1;i<9;i++)rows.push([center+half+(95-center-half)*i/9,0]);
      for(let z=95;z<=250;z+=5)rows.push([z,0]);
      const stride=rows.length;
      for(const [j,[z,depth]] of rows.entries()){
        const woods=smooth(Math.max(-x-25,Math.min(-z-46,20-x)),0,12);
        const t=1-.39*blend(x,z)-.39*woods+.089*drift(x*.25,z*.25);
        const i=pos.length/3;
        pos.push(x,height(x,z)-depth,z);uv.push(x/14,z/14);
        if(depth>0)shade.push(t*.74,t*.56,t*.53);
        else shade.push(t*.94,t,t*.92);
        if(i>=stride && j)indices.push(i-stride-1,i-stride,i,i-stride-1,i,i-1);
      }
    }
    const land=new THREE.BufferGeometry();
    land.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    land.setAttribute('color',new THREE.Float32BufferAttribute(shade,3));
    land.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    land.setIndex(indices); land.computeVertexNormals();
    const mat=groundMat('hill'); mat.flatShading=false;mat.vertexColors=true;
    const ground=new THREE.Mesh(land,mat);ground.receiveShadow=true;g.add(ground);
    const ridge=new THREE.BufferGeometry(), top=[],faces=[];
    for(let i=0;i<suwonCrest.length;i++){
      const a=i*2*Math.PI/suwonCrest.length;
      const x=Math.sin(a)*300,z=-Math.cos(a)*300,k=i*2,l=(k+2)%(suwonCrest.length*2);
      top.push(x,-34,z,x,suwonCrest[i]+5,z);
      faces.push(k,l,k+1,l,l+1,k+1);
    }
    ridge.setAttribute('position',new THREE.Float32BufferAttribute(top,3));ridge.setIndex(faces);ridge.computeVertexNormals();
    const skyMat=groundMat('skyline');skyMat.map=null;skyMat.side=THREE.DoubleSide;skyMat.flatShading=false;
    g.add(new THREE.Mesh(ridge,skyMat));
    // 별도의 시드로 숲을 만들어 산 배치가 고양이 동작이나 다른 지역의 수형에 영향을 주지 않는다.
    let seed=32918;
    const rng=()=> (seed=seed*16807%2147483647)/2147483647;
    for(let i=-20;i<21;i++) for(let j=-24;j<22;j++){
      const x=i*7.7+6*rng(),z=j*7.7+6*rng();
      const d=Math.hypot(x,z);
      if (d>171 || (x>-31 && z>-55 && x<101 && z<96))continue;
      if(x<=-31 && x>=-65 && (Math.abs(z-roadZ(x))<6.6 || Math.abs(z-creekSection(x)[0])<3.4))continue;
      if (x>0 && z>-72 && x<106 && z<120)continue;
      if (x>20 && z<-45 && x<65 && z>-102)continue;
      if (z>38 && x>-51 && x<80)continue;
      if (d>96 && rng()<.48) continue;
      const scale=(3.1+2.87*rng())*(1+smooth(d,66,165)*.81);
      canopy(x,height(x,z),z,scale,rng()*6.28);
    }
    // 스튜디오 남쪽 농로와 동쪽 밭을 돌아 올라가는 좁은 길.
    const country=M('#d8cab4',{map:pebbles});
    countryLane(g,farmRoad,3.45,country,.041);
    countryLane(g,[[49.7,85.7],[51,80.6],[61.1,62.7],[72.8,50.1],[85.9,40.5],[91.6,31.7],
      [92.8,23.6],[92.7,-10],[91.1,-29.4],[88.9,-39.6],[80.3,-75]],3.3,country,.037);
    countryLane(g,[[22,-75],[40,-59],[55.6,-45],[88.7,-39.65],[100,-41.5]],3.4,country,.032);
    for(const [x,z] of [[60,-40],[60,-29],[61,-17],[58,-10],[65,-13],[71,16],[74,27],[81,31],
      [90,19],[89,4],[88,-7],[26,-55],[17,-49],[4,-51],[-7,-52],[-18,-51],[-30,-49],[10,-59],[18,-56],[1,-57],[-10,-58],[84,-55],[89,-61],[21,-63]]){
      canopy(x,height(x,z),z,3.5+1.86*rng(),rng()*6.28);
    }
    // 숲은 농로 안쪽에 이어지고, 남쪽 밭의 시야는 열어 둔다.
    for(let i=0;i<23;i++) {
      const x=-52+rng()*20, z=-49+rng()*77;
      if(Math.abs(z-roadZ(x))>5.9 && Math.abs(z-creekSection(x)[0])>3.4) canopy(x,height(x,z),z,5.6+2*rng(),rng()*6.28);
    }
    for (const [x,z] of [[-64,27],[-61,35],[-69,31]]) canopy(x,height(x,z),z,4.6,rng()*6.28);
    suwonCreek(g);
  }
  function suwonCreek(g) {
    const saved=seed;
    seed=194106;
    const concrete=M('#c3bcaa',{map:pebbles}), rock=M('#807b6d',{vertexColors:true});
    const masonry=['#847f70','#948b79','#766f63'].map(c=>M(c,{map:pebbles}));
    // 도로와 물길이 교차하는 곳에는 낮은 턱이 있는 콘크리트 상판만 놓는다.
    const bridge=new THREE.Group();
    bridge.position.set(-34.74,0,29.13);bridge.rotation.y=-.355;g.add(bridge);
    box(3.94,.31,5.16,concrete,0,-.098,0,bridge);
    for(const side of [-1,1]) box(.2,.168,4.6,concrete,side*1.86,.126,0,bridge);
    const bank=(x,side)=>{
      const [z,r]=creekSection(x);
      return V(x,0,z+side*r);
    };
    // 윗면은 연속된 콘크리트 턱, 맞은편은 줄눈이 어긋나는 석축이다.
    const across=V(Math.cos(.355),0,Math.sin(.355));
    for(const side of [-1,1]) for(const [i,p] of creekLine.entries()){
      if(i===0)continue;
      const a=Math.max(-58,creekLine[i-1][0]),b=Math.min(41,p[0]);
      const start=bank(a,side),end=bank(b,side);
      // 다리의 양 옆면에서 둑이 끝나야 비스듬한 쪽 모서리에도 틈이 없다.
      const u=start.clone().sub(bridge.position).dot(across),v=end.clone().sub(bridge.position).dot(across);
      if(u>=-1.91 && v<=1.91)continue;
      if(u<-1.91 && v>-1.91)end.lerp(start,(v+1.91)/(v-u));
      else if(u<1.91 && v>1.91)start.lerp(end,(1.91-u)/(v-u));
      const d=end.clone().sub(start);
      const wall=new THREE.Group(), len=d.length();
      wall.position.copy(start);wall.rotation.y=-Math.atan2(d.z,d.x);g.add(wall);
      box(len+.028,.165,.35,concrete,len/2,-.014,0,wall);
      if(side<0)box(len+.02,.86,.24,concrete,len/2,-.51,0,wall,false);
      else for(let row=0;row<3;row++){
        for(let x=0;x<len-.001;) {
          const w=Math.min(len-x,.49+.53*rand());
          box(Math.max(.001,w-.008),.29,.26+rand()*.06,masonry[Math.floor(rand()*3)],x+w/2,-.245-row*.3,-.078,wall,false);
          x+=w;
        }
      }
    }
    // 초여름에는 풀과 돌 사이로 좁은 수면만 간간이 보인다.
    const edges=[[],[]],blades=[],colors=[];
    function rush(x,y,z,h) {
      for(let j=0;j<12;j++){
        const a=rand()*6.28, dx=Math.sin(a),dz=Math.cos(a),l=h*(.46+.63*rand()), w=.014+.032*rand();
        const b=l*(rand()*.72+.1),c=.72+.6*rand();
        blades.push(x-dz*w,y,z+dx*w,x+dz*w,y,z-dx*w,x+dx*b,y+l,z+dz*b);
        colors.push(.41,.47,.32,.52,.59,.41,c,c,c*.85);
      }
    }
    for(let i=-224;i<=164;i++){
      const x=i*.25, [z,r]=creekSection(x), sway=.19*Math.sin(x*.78)+.11*drift(x,.16*z);
      for(const side of [-1,1]){
        edges[(side+1)/2].push([x,z+sway+side*(.39+.13*drift(x,z)+rand()*.16)]);
        if(x>-37 && x<-32) continue;
        const boulder=new THREE.Mesh(TG.tuft,rock);
        const size=.075+.27*rand();
        boulder.position.set(x,-1.113+size*.18,z+sway+side*(.28+rand()*.94));
        boulder.scale.set(size,size*.78,size*1.27);boulder.rotation.y=rand()*6;g.add(shade(boulder));
        const lush=.52+.4*Math.sin(x*1.23+side)+.16*drift(x*.42,z);
        for(let j=0;j<3;j++)rush(x+rand()*.26,-.99,z+side*r*(.24+rand()*.59),.64+.92*lush);
        if(rand()<.63)rush(x,-.07,z+side*(r+.2+rand()*.31),.18+.49*lush);
      }
    }
    // 농로 옆 녹지와 안내판 아래의 낮은 풀로 포장 끝을 드러낸다.
    for(let i=0;i<520;i++){
      const x=-2.76+rand()*21,z=roadZ(x)-2.38-rand()*2.42;
      if(x>fieldX(z)+.2)rush(x,-.046,z,.11+rand()*.22);
    }
    const ripple=canvasTex((ctx,n)=>{
      ctx.fillStyle='#b6beba';ctx.fillRect(0,0,n,n);
      for(let i=0;i<1150;i++){
        ctx.fillStyle=i%5===0?'#edffff8c':'#294c4c22';
        ctx.beginPath();ctx.ellipse(rand()*n,rand()*n,1+rand()*13,.35+rand()*.75,.48,0,Math.PI*2);ctx.fill();
      }
    },1,1,256);
    const water=M('#617970',{map:ripple,bumpMap:ripple,bumpScale:.036,roughness:.52});
    suwonSurface(g,[...edges[0],...edges[1].reverse()],water,-1.035,2.7);
    const grass=new THREE.BufferGeometry();
    grass.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));
    grass.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));grass.computeVertexNormals();
    const reeds=seasonalLeaf('#a6ab65','#76964a','#af9255');
    reeds.side=THREE.DoubleSide;leafCycle.get(reeds).snow='#b8aa87';
    const mesh=new THREE.Mesh(grass,reeds);mesh.receiveShadow=true;g.add(mesh);
    // 맞은편의 낮게 다듬은 나무. 냇가에서 수관 아래로 줄기가 보인다.
    const needles=foliageMaterial(groundMat('range'),'leaf');
    for(let x=-29;x<28;x+=3.42+rand()*2.26) {
      const base=bank(x,1), h=1.47+rand()*.84;
      base.z+=1.18+rand()*1.26;
      const fork=base.clone().add(V(-.08,h*.34,.04));
      limb(g,base.clone().add(V(0,-.09,0)),fork,.104);
      for(let j=0;j<6;j++){
        const tip=base.clone().add(radial(j*2.4,j?.56+rand()*.44:.08,h*(j?.67+rand()*.23:1)));
        limb(g,fork,tip,.054);
        crown(g,tip,.87+rand()*.38,.47+rand()*.32,needles,TG.foliage);
      }
    }
    seed=saved;
  }
  function buildStudio1941() {
    // 기존 항공 배치의 ㄱ자 본채와 남쪽 별채. 테라스의 단차와 가구 간격은 마당 사진에서 추정.
    const g = plot('s1941', 54, 88, 'grass', -3, -6);
    const postWood = joinery('#724f38'), beamWood = joinery('#714631',false);
    const yard = 0.02, deck = 0.38;
    const gravel = groundMat('gravel'), stone = M('#bebcb2'), zinc = M('#9ca3a7', { roughness: .55, metalness: .13 });
    const orange = M('#ed692b'), yellow = M('#f6c519'), green = M('#43874e'), sand = M('#aa9985');
    const clay = M('#50362c', { roughness: .38 }), canvas = M('#dbc6a7'), metal = M('#282625');
    function group(parent, x, y, z, rot = 0) {
      const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.y = rot; parent.add(o); return o;
    }
    function round(parent, mat, x, y, z, top, base, h, n = 12) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(top, base, h, n), mat);
      m.position.set(x, y, z); parent.add(shade(m)); return m;
    }
    function bar(parent, mat, a, b, width, depth = width) {
      const v = new THREE.Vector3(...a), dir = new THREE.Vector3(...b).sub(v);
      v.addScaledVector(dir, .5);
      const m = box(width, dir.length(), depth, mat, v.x, v.y, v.z, parent);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    }
    function turned(parent, mat, x, y, z, profile, n = 12) {
      const m = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r,h]) => new THREE.Vector2(r,h)), n), mat);
      m.position.set(x, y, z); parent.add(shade(m)); return m;
    }
    // 진입로와 본채 옆 통로를 잇고, 느티나무 마당에서 두 단 올라오는 돌판 테라스.
    suwonSurface(g,[[-15,-31],[7,-31],[8.5,-18],[6.5,-5],[4.2,2.6],
      [-5.1,4.7],[-10,4.1],[-14.8,-3.2]],gravel,yard);
    // 축대 옆 마당과 본채 오른쪽 공터는 잔골재. 옛 사진의 회색 지붕은 현재 철거된 상태다.
    gravelDrive(g,[[-8,-2],[-9,4],[-13,10.5],[-16.2,16.2],[-21.65,26.25],[-16.3,27.5],
      [-11.6,20.3],[-8.7,15.9],[-6.9,10.3],[-2.3,4.8],[-1.2,-1.2]],-26,-4,'gravel',1.7,.028);
    const fines = groundMat('gravel');
    fines.bumpMap=pebbles; fines.bumpScale=.006;
    suwonSurface(g,[[3.6,-18.3],[7.2,-27],[11.5,-40],[10.6,-46],[13.5,-45.1],
      [19.9,-39.6],[14.7,-24.3],[8.2,-21.8]],fines,.022,1.12);
    const mulch = groundMat('trail');
    suwonSurface(g,[[-22,20],[-20,8],[-11.3,5.5],[-3,7],[3.6,11],[-2.9,31.6],[-10,27],
      [-11.8,23.7],[-18.5,23.3]],mulch,.008,5);
    const picket = M('#936449');
    function picketRun(a,b) {
      const z0=roadZ(a)-2.64, z1=roadZ(b)-2.64;
      const line=group(g,a,0,z0,-Math.atan2(z1-z0,b-a));
      const length=Math.hypot(b-a,z1-z0);
      for (const y of [.21,.63]) box(length,.074,.071,W.woodFrame,length/2,y,0,line);
      for (let x=.11; x<length; x+=.235) {
        box(.119,.812,.048,picket,x,.419,.057,line);
        box(.084,.084,.048,picket,x,.825,.057,line).rotation.z=Math.PI/4;
      }
    }
    picketRun(-29.6,-21.75); picketRun(-12.28,-2.9);
    box(11.8, .373, 12.6, stone, -2.9, .1865, -15.5, g);
    const terraceStone = flatMat(stonePavers, 6, 6.4);
    terraceStone.bumpMap=terraceStone.map; terraceStone.bumpScale=.012;
    strip(g, 11.8, 12.6, -2.9, -15.5, 0, terraceStone, deck);
    for(let i=0;i<23;i++) {
      const x=-8.55+i*.51;
      if (x < -6.59 || x > -4.19) box(.499,.116,.081,stone,x,.314,-9.164,g,false);
    }
    for(const [i,h] of [.26,.14].entries()) {
      for(let j=0;j<4;j++) box(.49,.026,.398,stone,-6.15+.5*j,h+.007,-9+.4*i,g,false);
    }
    snowLayer(g, 11.78, 12.58, -2.9, deck, -15.5, .078, (x,z) =>
      .032*drift(x*.81,z) - .078*THREE.MathUtils.smoothstep(-z,3.42,5.94));
    snowLayer(g, .6, 10.2, 3.4, .75, -14.3, .105);
    snowLayer(g, .61, 9.84, 2.81, .41, -14.25, .154);
    snowLayer(g, 2, .4, -5.4, .26, -9, .051);
    snowLayer(g, 2, .4, -5.4, .14, -8.6, .048);
    box(2, .26, .4, stone, -5.4, .13, -9, g);
    box(2, .14, .4, stone, -5.4, .07, -8.6, g);
    box(.82, .35, 9.5, gravel, -9.21, .175, -14.35, g);
    box(.6, .75, 10.2, gabion, 3.4, .375, -14.3, g);
    strip(g, 3.3, 8.6, 3.6, -23.7, 0, flatMat(stonePavers, 1.65, 4.3), .04);
    for (let i = 0; i < 2; i++) box(.4, .14 + .12 * i, 1.8, stone, 3.6 - .4 * i, .07 + .06 * i, -20.6, g);
    box(.58, .4, 9.8, C.soil, 2.81, .21, -14.25, g);
    for (const z of [-18.8, -14.3, -9.6]) box(.075, .81, .075, W.woodFrame, 2.49, .785, z, g);
    box(.105, .105, 9.4, W.planks, 2.49, 1.18, -14.2, g);
    [-18.45, -14.8, -11].forEach((z, i) => birch(g, 2.82, z, .52 + i * .032, .4));
    // 골강판의 골은 각 지붕 면의 처마에 직교한다. 경사는 한 장씩 맞대어 ㄱ자 안쪽에 골을 형성한다.
    const ribs = canvasTex((ctx, n) => {
      const fade = ctx.createLinearGradient(0, 0, n, 0);
      [[0, '#a5a7a9'], [.1, '#dadcdd'], [.17, '#fff'], [.83, '#f3f3f3'], [1, '#adafb2']].forEach(([at,c]) => fade.addColorStop(at,c));
      ctx.fillStyle = fade; ctx.fillRect(0, 0, n, n);
    }, 1, 1, 32);
    const silver = roofMat('#c8cdd0', { map: ribs, metalness: .14, roughness: .52 });
    const panel = M('#a8afb2', { map: ribs.clone(), metalness: .14, roughness: .52 });
    panel.map.repeat.set(23, 1);
    const surfaces = [], tex = [];
    function slope(axis, ...points) {
      for (let i = 2; i < points.length; i++) for (const p of [points[0], points[i-1], points[i]]) {
        surfaces.push(...p); tex.push(p[axis] / .21, p[1]);
      }
    }
    function roofLine(a,b) { bar(g, zinc, a, b, .125); }
    const sw = [-16.25,3.52,-20.95], se = [2.65,3.52,-20.95], east = [2.65,3.52,-33.45];
    const inner = [-3.75,3.52,-33.45], ne = [-3.75,3.52,-38.85], nw = [-16.25,3.52,-38.85];
    const ridgeW = [-10,5.66,-27.2], ridgeE = [-3.6,5.66,-27.2], ridgeN = [-10,5.66,-32.6];
    slope(0, sw, se, ridgeE, ridgeW); slope(2, se, east, ridgeE);
    slope(0, east, inner, ridgeW, ridgeE); slope(2, inner, ne, ridgeN, ridgeW);
    slope(0, ne, nw, ridgeN); slope(2, nw, sw, ridgeW, ridgeN);
    // ㄱ자 두 날개가 만나는 골도 실제 지붕의 물매와 맞춘다.
    for (const [cx,cz,w,d] of [[-6.8,-27.2,18.9,12.5],[-10,-29.9,12.5,17.9]]) {
      snowLayer(g, w, d, cx, 3.52, cz, .2, (x,z) => Math.min(w/2-Math.abs(x),d/2-Math.abs(z))*2.14/6.25);
    }
    [[sw,ridgeW],[se,ridgeE],[east,ridgeE],[inner,ridgeW],[ne,ridgeN],[nw,ridgeN],[ridgeW,ridgeE],[ridgeW,ridgeN]].forEach(([a,b]) => roofLine(a,b));
    // A동. 테라스 정면의 목재 격자창 옆에 검은 유리문과 흰 벽을 두고, 뒤쪽은 기존 배치에 맞춰 단순화.
    const main = group(g, -6.8, 0, -27.2);
    box(17.2, 3.4, 10.8, C.white, 0, 1.7, 0, main);
    box(10.8, 3.4, 5.4, C.white, -3.2, 1.7, -8.1, main);
    box(18.9, .15, 12.5, zinc, 0, 3.445, 0, main);
    box(12.5, .15, 5.4, zinc, -3.2, 3.445, -8.95, main);
    box(18.95, .105, .125, zinc, 0, 3.41, 6.27, main);
    windows(main, 17.2, 10.8, [
      ['front', -5.95, 1.87, 3.55, 1.82, W.woodFrame, 4, 2],
      ['front', -2.15, 1.78, 2.4, 2.18, W.dark, 2, 1],
      ['front', 1.37, 1.8, 3.68, 2.24, W.woodFrame, 4, 2],
      ['front', 5.04, 1.78, 2.99, 2.31, W.dark, 3, 1],
      ['right', 2.8, 1.26, 1.04, 2.15, W.dark, 1, 2], ['right', -1.8, 1.65, 1.8, 1.3, W.dark, 2],
      ['left', -2.4, 1.68, 1.3, 1.1, W.woodFrame, 2], ['back', 5.2, 1.6, 1.45, 1.2, W.dark, 2]
    ]);
    for (const x of [-3.56, -.72, 3.36, 6.7]) box(.27, 2.62, .31, postWood, x, 1.9, 5.54, main);
    box(10.62, .26, .35, beamWood, 1.56, 3.15, 5.58, main);
    box(11.2, .59, .6, C.white, 3, .295, 5.7, main);
    box(3, .485, .35, stone, 5.04, .2425, 6.175, main);
    box(.12, 3.4, .12, zinc, 8.47, 1.7, 5.49, main);
    const sign = M('#fff', { map: canvasTex((ctx,n) => {
      ctx.fillStyle = '#603522'; ctx.fillRect(0, 0, n, n);
      ctx.fillStyle = '#ffe5be'; ctx.font = 'bold 58px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('STUDIO1941', n / 2, 142, n - 36);
      ctx.fillRect(18, 160, n - 36, 4);
    }, 1, 1, 256) });
    box(1.05, .62, .06, sign, 7.56, 1.92, 5.44, main);
    box(.19, .34, .14, C.lamp, 7.56, 2.65, 5.47, main);
    for (let x = -3.25; x < 6.7; x += 1.22) box(.095, .13, .8, W.woodFrame, x, 3.32, 5.8, main);
    // 현장 사진의 정면 낮은 문턱과 손잡이, 홈통 연결부와 간판의 황동 고정점.
    for (const x of [-2.15,5.04]) {
      const wide = x>0;
      for (const s of [-1,1]) {
        const u=x+(wide ? -.5 : 0)+s*.115;
        round(main,metal,u,1.61,5.624,.018,.018,.51,8);
        for(const y of [1.42,1.8]) box(.038,.038,.15,metal,u,y,5.55,main,false);
      }
      box(wide ? 3 : 2.47,.046,.154,metal,x,.631,5.49,main);
    }
    for (const x of [7.105,8.015]) for(const y of [1.704,2.14])
      round(main, zinc, x,y,5.475,.019,.019,.011,8).rotation.x=Math.PI/2;
    for(const y of [.67,2.71,3.26]) box(.172,.039,.15,metal,8.47,y,5.49,main,false);
    box(.19,.19,.67,zinc,8.47,3.28,5.84,main);
    for (const x of [-3.56,-.72,3.36,6.7]) {
      box(.302,.135,.34,stone,x,.652,5.54,main);
      box(.357,.104,.358,beamWood,x,2.973,5.54,main);
    }
    // B동. 남쪽은 목재 반벽과 처마 밑 진입부이며 북쪽은 유리문이 있는 박공이다.
    const annex = group(g, -11.8, 0, -14.3, Math.PI / 2);
    box(9.4, 3.06, 4.4, C.white, 0, 1.53, 0, annex);
    windows(annex, 9.4, 4.4, [
      ['front', 1.25, 1.69, 6.35, 1.93, W.woodFrame, 7, 2],
      ['front', -4.02, 1.62, 1.05, 2.04, W.dark],
      ['left', .28, 1.62, 3.36, 2.06, W.woodFrame, 3],
      ['right', .38, 1.64, 3.19, 2.08, W.dark, 3],
      ['back', 1.05, 1.91, 1.8, .95, W.white, 2]
    ]);
    box(1.21, 2.38, .092, panel, -2.77, 1.71, 2.25, annex);
    box(.16, .28, .12, C.lamp, -2.78, 2.54, 2.36, annex);
    for (const x of [-6.6, -4.65, -2.08, 4.6]) box(.19, 2.58, .21, postWood, x, 1.79, 2.26, annex);
    box(11.53, .19, .22, beamWood, -1.05, 2.9, 2.26, annex);
    box(2.25, .5, 4.44, C.deck, -5.82, .25, 0, annex);
    box(2.3, .34, .38, W.planks, -5.82, .17, 2.41, annex);
    box(2.3, .18, .38, W.planks, -5.82, .09, 2.79, annex);
    box(.12, 1.15, 4.42, W.planks, -6.8, 1.075, 0, annex);
    box(.12, 1.05, 4.2, C.glass, -6.8, 2.18, 0, annex);
    for (let k = 0; k <= 6; k++) box(.18, 1.42, .095, W.woodFrame, -6.8, 2.3, (k - 3) * .71, annex);
    box(12.6, .14, 5.56, zinc, -1.06, 3.13, 0, annex);
    for(let i=0;i<11;i++) box(.193,.026,4.41,beamWood,-4.805-i*.202,.505,0,annex,false);
    for(let i=0;i<8;i++) box(.032,.132,4.4,beamWood,-6.873,.585+.141*i,0,annex,false);
    box(6.74,.074,.196,beamWood,1.27,.626,2.292,annex);
    for(const x of [-4.69,-2.08,4.61]) box(.224,.146,.251,stone,x,.533,2.26,annex);
    const bNW = [-14.58,3.2,-19.54], bNE = [-9.02,3.2,-19.54], bSW = [-14.58,3.2,-6.94], bSE = [-9.02,3.2,-6.94];
    const bN = [-11.8,4.29,-19.54], bS = [-11.8,4.29,-8.65];
    slope(2,bNE,bN,bS,bSE); slope(2,bNW,bSW,bS,bN); slope(0,bSW,bSE,bS);
    snowLayer(g, 5.56, 12.6, -11.8, 3.2, -13.24, .174,
      (x,z) => 1.09*Math.min(1-Math.abs(x)/2.78, (6.3-z)/1.71));
    // 세로 골을 가진 박공 끝판은 처마에서 유리문 쪽으로 물린다.
    slope(0,[-9.02,3.2,-19],[-14.58,3.2,-19],[-11.8,4.29,-19]);
    [[bN,bS],[bNE,bN],[bNW,bN],[bSW,bS],[bSE,bS]].forEach(([a,b]) => roofLine(a,b));
    const steel = new THREE.BufferGeometry();
    steel.setAttribute('position', new THREE.Float32BufferAttribute(surfaces, 3));
    steel.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
    steel.computeVertexNormals(); g.add(shade(new THREE.Mesh(steel, silver)));
    for (const z of [-11.8,-14.6,-17.4]) {
      box(.11, .31, .11, W.dark, -9.05, .5, z, g);
      box(.18, .21, .18, C.lamp, -9.05, .76, z, g);
      halo(g,-9.05,.76,z,.96);
      box(.21, .045, .21, W.dark, -9.05, .885, z, g);
    }
    // 석등은 둥근 받침, 열린 화사석, 귀가 들린 지붕을 분리해 보이게 한다.
    const light = group(g, -4, deck, -16.3);
    strip(light, 1.15, 1.15, 0, 0, 0, gravel, .012);
    box(.68, .12, .68, stone, 0, .07, 0, light);
    round(light, stone, 0, .21, 0, .22, .35, .17, 8);
    for (let k = 0; k < 4; k++) {
      const p = group(light, 0, 0, 0, k * Math.PI / 2);
      turned(p, stone, .17, .28, 0, [[.08,0],[.13,.12],[.085,.29],[.12,.44],[.1,.56]], 7);
      box(.085, .41, .085, stone, .195, 1.125, .195, p);
    }
    round(light, stone, 0, .87, 0, .36, .295, .11, 8);
    round(light, C.lamp, 0, 1.11, 0, .086, .086, .23, 8);
    halo(light,0,1.11,0,1.14);
    turned(light, stone, 0, 1.32, 0, [[0,0],[.45,0],[.48,.12],[.38,.095],[.16,.24],[.12,.26],[.095,.38],[0,.44]], 8);
    // 검은 망과 붉은 철판 갓, 긴 연통.
    contact(g,-4,-16.3,1.72,1.72,deck);
    contact(g,2.1,-19.8,1.8,1.73,deck);
    const fire = group(g, 2.1, deck, -19.8);
    round(fire, W.chiminea, 0, .18, 0, .45, .405, .28);
    round(fire, metal, 0, .66, 0, .356, .424, .69);
    turned(fire, W.chiminea, 0, 1, 0, [[0,0],[.49,0],[.5,.045],[.3,.19],[.19,.36],[.14,.57],[.138,1.17],[0,1.17]], 18);
    round(fire, metal, 0, 2.2, 0, .12, .17, .08);
    for(let i=0;i<9;i++) {
      const a=i*Math.PI*2/9;
      bar(fire,W.chiminea,[.425*Math.cos(a),.298,.425*Math.sin(a)],[.37*Math.cos(a),1.01,.37*Math.sin(a)],.018);
    }
    round(fire,metal,0,2.275,0,.148,.184,.048);
    const spokes = W.dark.clone(), folded = M('#b8a990');
    R.umbrellas = { open:[C.parasol,canvas,spokes], folded };
    function shadeTable(parent, radius, mat, square) {
      round(parent, W.dark, 0, 1.24, 0, .027, .039, 2.48, 8);
      const cap = round(parent, mat, 0, 2.36, 0, .06, radius, .34, square ? 4 : 8);
      turned(parent,folded,0,1.01,0,[[0,0],[.187,0],[.104,.49],[.13,.74],[.045,1.53],[0,1.57]],9);
      if (square) cap.rotation.y = Math.PI / 4;
      round(parent, mat, 0, 2.54, 0, .055, .085, .09, 8);
      for (let k = 0; k < 8; k += square ? 2 : 1) {
        const a = Math.PI * (k + (square ? 1 : 0)) / 4;
        bar(parent, spokes, [0,2.01,0], [Math.cos(a) * radius,2.195,Math.sin(a) * radius], .022);
      }
    }
    function seat(parent, x, z, angle, color, frame = color) {
      const chair = group(parent, x, 0, z, angle);
      box(.46, .05, .435, color, 0, .445, 0, chair);
      for (const s of [-1,1]) {
        bar(chair, frame, [s*.226,0,.22], [s*.202,.44,.15], .037);
        bar(chair, frame, [s*.226,0,-.2], [s*.202,.86,-.25], .037);
      }
      if (color === green || color === sand) {
        box(.449,.045,.05,color,0,.85,-.25,chair);
        for(let i=-3;i<=3;i++) bar(chair,frame,[.053*i,.48,-.221],[.053*i,.841,-.252],.024);
        for(const s of [-1,1]) {
          bar(chair,frame,[s*.214,.664,-.25],[s*.214,.664,.184],.032);
          bar(chair,frame,[s*.214,.436,.184],[s*.214,.664,.184],.032);
        }
      } else box(.457, .162, .053, color, 0, .785, -.245, chair);
    }
    function longTable(x,z,mat) {
      const set = group(g, x, deck, z);
      // 메인 테라스 사진의 작은 노란 화병 두 점.
      for (const dz of [-1.24,1.24]) {
        round(set,yellow,0,.851,dz,.045,.066,.14);
        round(set,yellow,0,.935,dz,.032,.025,.05);
      }
      snowLayer(set, .96, 3.81, 0, .782, 0, .107);
      for (const dz of [-1.24,0,1.24]) contact(set,0,dz,2.83,3.35);
      for (let k = -3; k <= 3; k++) box(.125, .065, 3.8, mat, k * .137, .75, 0, set);
      for (const s of [-1,1]) {
        for (const end of [-1,1]) box(.07, .74, .07, mat, .41*s, .37, end*1.74, set);
        for (let i = 0; i < 5; i++) seat(set, s*.773, (i-2)*.766, -s*Math.PI/2, mat);
      }
    }
    longTable(-6.65, -15.2, green); longTable(.8, -14.4, sand);
    for (const [x,mat] of [[-4.85,orange],[-1.25,yellow]]) {
      const set = group(g, x, deck, -19.7);
      box(.8, .052, .81, mat, 0, .74, 0, set);
      for (const s of [-1,1]) {
        seat(set, .713*s, 0, -s*Math.PI/2, mat);
        for (const f of [-1,1]) bar(set, mat, [f*.29,0,s*.258],[f*-.29,.72,s*.258], .036);
      }
      shadeTable(set, 1.61, C.parasol, true);
      contact(set,0,0,3,1.7);
    }
    for (const [x,z] of [[-10.5,-4],[-1.55,-3.2]]) {
      const set = group(g, x, yard, z, .33);
      round(set, C.deck, 0, .74, 0, .574, .574, .068, 20);
      round(set, metal, 0, .37, 0, .07, .143, .72);
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2;
        seat(set, -.87*Math.sin(a), -.87*Math.cos(a), a, C.deck, metal);
      }
      shadeTable(set, 1.59, canvas, false);
      contact(set,0,0,3,2.9);
    }
    // 느티나무 둘레를 비운 붉은 판재 벤치, 테라스 아래 장독과 장작.
    specimen(g,-6,-4,.98,'zelkova');
    for (let i = 0; i < 4; i++) {
      const side = group(g, -6, 0, -4, i * Math.PI / 2);
      snowLayer(side, 2.57, .46, .26, .45, 1.3, .076);
      for (const z of [1.18,1.42]) box(2.6, .085, .222, W.planks, .26, .4075, z, side);
      for (const x of [-.79,1.27]) box(.22, .37, .335, stone, x, .185, 1.3, side);
    }
    box(6.4, .12, .155, W.planks, -.52, .765, -9.37, g);
    for (const x of [-3.5,-.7,2.5]) box(.11, .37, .11, W.dark, x, .56, -9.37, g);
    for (const [i,k] of [.8,.93,1.16,.9,.67,.56].entries()) {
      const jar = turned(g, clay, -2.8 + .82*i, yard, -8.59,
        [[.23,0],[.34,.28],[.31,.56],[.22,.66],[.25,.7],[.25,.76],[0,.76]], 12);
      jar.scale.setScalar(k);
    }
    for (let k = 0; k < 3; k++) for (let j = 0; j < 8-k; j++) {
      const log = round(g, (j+k)%3 ? W.woodFrame : C.deck, 2.3 + (.5*k+j)*.245, .145 + k*.209, -3.42, .12, .12, .68, 7);
      log.rotation.x = Math.PI / 2;
    }
    box(2.16, .067, .74, W.planks, 3.16, .708, -3.42, g);
    for (const [x,z] of [[-9.9,-6.7],[-8.65,-7.7],[2.56,-8.35],[3.95,-12],[3.95,-16],[3.95,-18.8]]) {
      round(g, green, x, .202, z, .275, .22, .39, 8);
      decid(g, x, z, .215, .33);
    }
    // 남쪽 소건물은 박공 쪽 미닫이문과 반대편의 낮은 띠창으로 구분.
    const gate = building({ w: 5.2, d: 4, h: 2.8, wall: M('#e8ac4e'), roof: roofMat('#343b40'), roofH: .81, over: .32,
      x: -19.08, z: 14.15, rot: Math.PI / 2 - .53, parent: g, win: [
        ['front', .56, 1.48, 1.35, 1.19, W.white, 2], ['left', 0, 1.16, 2.16, 2.08, W.white, 2],
        ['right', 0, 1.47, 2.06, .52, W.white, 2]] });
    gate.scale.setScalar(.8);
    box(.15,.18,.163,C.lamp,-2.7,2.68,0,gate);
    halo(gate,-2.81,2.68,0,.84);
    box(.104,.148,2.61,W.dark,-2.67,2.36,0,gate);
    for (const y of [.755,2.195]) box(1.72,.113,.14,W.dark,.56,y,2.077,gate);
    box(.86,.108,3.94,W.woodFrame,-3.02,.078,0,gate);
    box(.445,.064,2.85,stone,-3.66,.034,0,gate);
    for (let i=0;i<5;i++) box(.155,.023,3.95,postWood,-2.683-i*.17,.144,0,gate);
    for (const z of [-1.7,1.7]) lampPost(gate,-3.355,z,.34);
    // 동쪽 경계의 세로 골판 울타리. 기존 마당 쪽 경계선을 따라 판 끝 안쪽에서 마친다.
    const fence = group(g, fieldX(11.9), 0, 11.9, Math.PI/2 - Math.atan(.322));
    const sheet = M('#b4c6d0', { map: ribs.clone(), metalness: .14, roughness: .52 });
    const steelPost = M('#7c8a8f', { roughness: .58, metalness: .18 });
    sheet.map.repeat.set(24, 1);
    const bay = 44.5 / 17;
    for (let i = 0; i <= 17; i++) {
      const x = (i - 8.5) * bay;
      box(.079, 1.84, .092, steelPost, x, .92, 0, fence);
      if (i > 0 && i < 17) box(bay - (i<6?.34:.092), 1.72, .042, sheet, x + bay/2, .918, 0, fence);
    }
    for (const y of [.32,1.65]) box(44.56,.046,.079,steelPost,0,y,.054,fence);
    snowLayer(fence,44.5,.09,0,1.78,0,.06);
    // 안내판과 걸이는 도로 쪽 첫 철판을 비운 자리에 고정한다. 두 지주는 울타리와 공유한다.
    const marker=group(fence,-8*bay,0,.105);
    const arrow = M('#fff',{map:canvasTex((c,n)=>{
      c.fillStyle='#653329'; c.fillRect(0,0,n,n);
      c.fillStyle='#fff6e7'; c.fillRect(0,166,n,90);
      c.font='600 27px sans-serif'; c.fillText('STUDIO',13,132);
      c.font='500 61px sans-serif'; c.fillText('1941',114,130,129);
      c.strokeStyle='#49221e'; c.lineWidth=7; c.beginPath(); c.moveTo(206,212);
      c.lineTo(49,212); c.lineTo(77,187); c.stroke();
    },1,1,256)});
    box(.988,.86,.044,arrow,0,.964,.06,marker);
    for(const y of [.51,1.42])box(1.13,.042,.065,beamWood,0,y,.066,marker);
    for(const x of [-.34,.34])box(.018,1.345,.056,steelPost,x,.984,.012,marker);
    const grate=group(g,-3.96,0,35.31,Math.PI/2-.673);
    box(3.43,.016,.274,metal,0,.05,0,grate,false);
    for(let i=-26;i<=26;i++)box(.028,.013,.276,steelPost,i*.064,.065,0,grate,false);
    [[-18,-38],[-12,-40],[-3,-40.5],[5,-39],[-19,-30],[-18,-20],[-19,-8],[-18,4],[-20,9],[-23.6,18.8],[-26,21],[8,-36],
      [-20,-15],[-17,-3],[-18.3,7.4],[-23,12],[1,-36],[5.3,-29],[4.3,-24],[7,-19],[10,-14],[8,-8],[7.2,-2],[-12,4],[-1,4]]
      .forEach(([x,z],i) => decid(g,x,z,1.24+(i%3)*.22));
    [[-21,-36],[-16,-41],[-21,-24],[-21,10],[-25,22],[-23,5],[-21,-3],[-20,-18],[3,-39]]
      .forEach(([x,z]) => conifer(g,x,z,1.48));
    [[-9.15,23],[-6.7,16],[-4.86,9],[-4.43,12],[-3.1,17.2],[1,8],[2,13],[1.8,17],[-1.3,23],[4,7],[.6,21],[2.9,14]]
      .forEach(([x,z],i) => birch(g,x,z,.86+(i%3)*.12));
    [[4.6,6],[-8.1,17.82],[-4.6,28.4]].forEach(([x,z]) => decid(g,x,z,1.72));
    for (const [x,z] of [[-28,19],[-26,17],[6,-35],[7,-32],[14,-19],[12.7,-18],[11.4,-15],[10,-10],[8.3,-5]]) {
      birch(g,x,z,.95+grain()*.38);
    }
    // 본채 뒤의 평탄한 숲을 지나서 산 능선이 시작된다.
    for (let i=0; i<10; i++) {
      const x=-26+i*4.04;
      decid(g,x,-45.83+1.42*Math.cos(3*i),1.17+grain()*.46);
      if (i%2===0) conifer(g,x+1.93,-47.6+grain(),1.36+grain()*.44);
    }
    for (let i=0; i<16; i++) {
      const z=-40.5+i*4.03;
      decid(g,-25.4+grain()*2.47,z,1.24+grain()*.48);
      if (i%3) conifer(g,-27.48,z+1.3,1.27+grain()*.54);
    }
    // 입구의 봄꽃은 수종이 확인되지 않아 현장 사진의 연분홍빛만 반영한다.
    const flowering = seasonalLeaf('#f2cdcf','#72974c','#bf693c');
    for (const [x,z] of [[-29,17],[-27,12],[-29,22],[-12.1,24.37],[-10.94,20.3],[-7.85,20.72],[-5,28],[-3.6,25],[-3.1,30.6]]) {
      decid(g,x,z,1.68+grain()*.54);
    }
    for (const [x,z] of [[-23.36,21.8],[-21.94,18.94]]) decid(g,x,z,1.78,0,flowering);
    for (let i=0;i<46;i++) {
      const east=i%3===0, side=east ? 4.76+grain()*6.3 : -4.67-grain()*4.2;
      const z=20.1+grain()*3.12, x=driveX(z)+side;
      crown(g,V(x,.32,z),.38+grain()*.57,.36+grain()*.51,decidMats[i%3],TG.tuft);
    }
    // 진입로 위로 뻗은 낮고 넓은 수관. 꺾이는 지점까지 줄기 사이로 길을 남긴다.
    const saveSeed=seed;
    for (const [x,z,w,h] of [[-21.36,23.7,2.15,1.34],[-14.1,24.86,2.1,1.18],
      [-12.64,21.92,2.04,1.35],[-15.32,12.48,1.97,1.23],[-7.87,14.87,1.9,1.29],[-5.73,27.3,1.79,1.35]]) {
      const maple=group(g,x,0,z);
      maple.scale.set(w,h,w);
      decid(maple,0,0,1,0);
    }
    for(let i=0;i<18;i++) {
      const z=6+i*.94, shift=i%2?3.96:5.48;
      const x=driveX(z)+shift+.35*Math.cos(i*3.82);
      if (i%3!==1) birch(g,x,z,.69+.11*Math.sin(i));
    }
    seed=saveSeed;
    // 자갈 띠와 화단, 사진 속 분홍색 꽃.
    const petal = M('#cc6581'), bloom = M('#efdaca');
    for (let i=0; i<34; i++) {
      const x=2.64+grain()*.28, z=-18.93+i*.27;
      crown(g,V(x,.58,z),.22,.19,decidMats[i%2],TG.blob);
      for (let j=0;j<3;j++) crown(g,V(x-.17+grain()*.28,.7+grain()*.14,z+grain()*.16),.053,.046, i%4 ? petal : bloom,TG.blob);
    }
    R.flowers.push(petal,bloom);
    // 저녁 사진의 따뜻한 처마 조명, 느티나무 아래의 상향등과 화단 쪽의 찬 빛.
    for (const x of [-10.27,-7.45,-3.32,.18]) {
      box(.128,.055,.128,C.lamp,x,3.29,-21.16,g,false);
      halo(g,x,3.18,-21.16,.94);
    }
    for (const z of [-17.74,-14.64,-10.95]) {
      box(.12,.055,.12,C.lamp,-9.23,3.03,z,g,false);
      halo(g,-9.18,2.99,z,.95);
    }
    pointLight(g,-3,2.87,-19.36,21);
    pointLight(g,-8.24,2.41,-13.2,16);
    pointLight(g,-5.14,.92,-4.62,18,'#ffbf71',10);
    pointLight(g,3.58,1.08,-14.15,16,'#a5e1f7',10);
    pointLight(g,-8.59,1.91,-19.46,12,'#ffdfa9',8);
  }
  function buildForest() {
    // 두 동의 축과 같은 외곽 치수는 기존 배치를 유지한다. pf-fo-dw-plan의 도면 아래가 북쪽이다.
    const g = plot('forest', 65, 51, 'grass', -1.5, -5.5);
    forestHorizon(g);
    const frame = (parent, x, y, z, angle = 0) => {
      const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = angle; parent.add(f); return f;
    };
    // 높은 데크의 동을 마당의 기준 좌표로 사용하고, 낮은 쪽 A동은 별도 축을 둔다.
    const a = frame(g, -12.1, 0, 1.6, -0.37), hallA = frame(g, 4, forecourtY, 0, -Math.PI / 2 - 0.31);
    // 북동쪽 자갈 진입로는 가운데 동 북쪽에서 끝나고, 돌배나무 주변 잔디와 포장으로 이어진다.
    const edge = [[10,-19],[12.9,-22.3],[18.2,-24.6],[23.1,-29.25],[25.93,-26.36],
      [20.7,-21.27],[15.56,-19.11],[10,-13],[10.8,-10],[10.5,-6],[6,-4.4],[2,-5.8],
      [-1.2,-5],[-2.14,-7.3],[-.55,-8.42],[1.01,-11.8],[2.5,-15.3],
      [2.68,-15.61],[4.41,-20.12],[6.24,-20.17]];
    gravelDrive(g,edge,-6,-32,'drive',3.4,forecourtY+.02);
    const shingle = roofMat('#49403d'), post = M('#6e3c2b'), railWood = M('#8b5139'), plank = M('#96664d'), worn = M('#876451');
    const stone = [C.stone, M('#7a7465'), M('#b2a58d')], rockGeo = new THREE.DodecahedronGeometry(1, 0);
    function rock(parent, x, y, z, w, h, d, i) {
      const m = new THREE.Mesh(rockGeo, stone[i % 3]);
      m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.set(0.09 * (i % 4), i * 0.73, i % 2 ? 0.12 : -0.08);
      parent.add(shade(m));
      if (h>.22) {
        // 각진 바위의 윗부분에만 두께가 다른 눈 모자를 씌운다.
        const cap=new THREE.Mesh(TG.drift,C.snow);
        cap.position.set(x+w*.055,y+h*.748,z-d*.041);
        cap.scale.set(w*.68,Math.min(.23,.096+h*.19),d*.633);
        cap.rotation.set(m.rotation.x,m.rotation.y,m.rotation.z);
        cap.receiveShadow=true;
        parent.add(cap);
      }
    }
    function stoneEdge(parent, x, z, n, h) {
      for (let i = 0; i < n; i++) rock(parent, x + i * 0.75, h * 0.31, z + Math.sin(i) * 0.08, 0.57, h * (0.65 + 0.1 * (i % 3)), 0.5, i);
    }
    // 방아다리로 쪽에서 보이는 콘크리트 입구, 낮은 차단봉과 자연석.
    const entrance = frame(g,24.5,forecourtY,-27.8,-.79);
    strip(entrance,4.04,4.73,0,.03,0,M('#afada3'),.024);
    for (const sign of [-1,1]) {
      box(.12,.89,.12,post,sign*1.97,.44,1.69,entrance);
      for (let i=0; i<5; i++) rock(entrance,sign*(2.6+.38*Math.sin(i)),.24,i*.91-1.42,.64,.54,.61,i);
    }
    box(3.74,.086,.085,railWood,0,.576,1.69,entrance);
    box(3.74,.06,.067,railWood,0,.272,1.69,entrance);
    for (let i=0; i<8; i++) box(.044,.552,.041,post,(i-3.5)*.451,.42,1.69,entrance).rotation.z=(i%2?1:-1)*.97;
    for (let i=0;i<5;i++) box(.105,1.53,.125,worn,2.16+i*.131,.76,1.62,entrance);
    for (const x of [-25,-18,-12,-5,1,7,12,17,27,29]) conifer(g,x,x>22?-19:-28,1.06);
    // 같은 크기의 흰 격자창 여섯 짝을 두 짝씩 묶고 박공에 큰 창과 다락창을 낸다.
    function cabin(parent, floor, side) {
      const win = ['front','back'].flatMap(face => [-2.22,0,2.22].map(u => [face,u,1.42,1.84,1.53,W.white,4,4]));
      win.push([side,5.23,1.16,0.94,2.05,W.white,2,5], ['left',0,1.28,2.45,2.22,W.white,6,4]);
      if (parent === hallA) {
        // forest-hall-a-01과 05에서 난로는 뒷박공의 두 창 사이, 다락은 맞은편이다.
        for (const u of [-1.21,1.21]) win.push(['right',u,1.48,1.18,1.70,W.white,3,4]);
        win.push(['left',0,3.55,0.48,0.9,W.white,2,3]);
      } else {
        win.push(['right',0,1.43,2.42,1.55,W.white,6,4],['right',0,3.55,0.48,0.9,W.white,2,3]);
      }
      const house = building({ w: 13.6, d: 5.2, h: 3, over: 0.79, roofH: 2.25, roof: shingle,
        wall: sidingWall, cap: sidingCap, parent, win: win.map(p => [...p, 'forest']), blob: false });
      house.position.y = floor;
      strip(parent, 16, 8, 0, 0, 0, blobMat, 0.04).renderOrder = 1;
      for (const sign of [-1,1]) {
        for (let i = -2; i <= 2; i++) box(0.31, floor, 0.31, C.dark, 3.1 * i, floor / 2, sign * 2.17, parent);
        box(13.58, 0.18, 0.15, post, 0, floor - 0.09, sign * 2.49, parent);
        for (const x of [-6.76,6.76]) box(0.13, 3, 0.13, post, x, 1.5, sign * 2.56, house);
        for (let i = -9; i <= 9; i++) {
          box(0.09,0.125,0.91,railWood,i * 0.75,3.115,sign * 2.99,house).rotation.x = sign * Math.atan2(2.25,3.39);
        }
        box(0.11, 0.24, 0.13, C.lamp, -6.87, 2.46, sign * 1.7, house);
        halo(house,-6.98,2.46,sign*1.7,1.91);
        const lampY = parent === hallA ? 2.69 : 2.46;
        box(0.11, 0.24, 0.13, C.lamp, 6.87, lampY, sign * 1.7, house);
        halo(house,6.98,lampY,sign*1.7,1.91);
      }
    }
    // 목재 기둥 위 데크와 두 높이를 잇는 계단. 각 단 높이와 돌 크기는 사진 비례로 추정.
    const high = 4*.18, low = -forecourtY;
    cabin(a, high, 'back'); cabin(hallA, low, 'front');
    // A동 뒤 벽에서 나온 연통은 박공 처마 바깥에서 수직으로 올라간다.
    const flue = frame(hallA, 6.8, low + 2.2, 0), reach = .79 + .24, rise = 3.68;
    function duct(radius, length, x, y, across=false) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,length,12), C.dark);
      if (across) shaft.rotation.z = Math.PI / 2;
      shaft.position.set(x,y,0); flue.add(shade(shaft));
    }
    duct(.168,.06,.028,0,true);
    duct(.094,reach,reach/2,0,true);
    duct(.098,rise+.14,reach,(rise-.14)/2);
    for (const h of [.56,1.96]) {
      box(reach,.055,.067,C.dark,reach/2,h,0,flue);
      duct(.116,.062,reach,h);
    }
    const cover = new THREE.Mesh(new THREE.ConeGeometry(.20,.145,12),C.dark);
    cover.position.set(reach,rise+.06,0); flue.add(shade(cover));
    function deck(parent, x0, x1, z0, z1, y) {
      const w = x1 - x0, d = z1 - z0, count = Math.ceil(d / 0.19);
      box(w, 0.17, d, post, x0 + w/2, y - 0.115, z0 + d/2, parent);
      snowLayer(parent,w,d,x0+w/2,y,z0+d/2,.096);
      for (let i = 0; i < count; i++) {
        box(w, 0.036, d / count - 0.01, i % 4 ? plank : worn, x0 + w/2, y - 0.018, z0 + (i + 0.5) * d / count, parent, false);
      }
      for (const x of [x0 + 0.24,x1 - 0.24]) for (const z of [z0 + 0.24,z1 - 0.24]) {
        box(0.19, y - 0.19, 0.19, post, x, (y - 0.19) / 2, z, parent);
      }
    }
    function rail(parent, x, z, y, dx, dz, light = false) {
      const len = Math.hypot(dx,dz), n = Math.ceil(len / 1.4), line = frame(parent,x,y,z,Math.atan2(-dz,dx));
      for (let i = 0; i <= n; i++) box(0.1, 1, 0.1, post, i * len / n, 0.32, 0, line);
      for (const h of [0.14,0.48,0.82]) box(len + 0.11, 0.075, h > 0.8 ? 0.16 : 0.062, railWood, len / 2, h, 0, line);
      snowLayer(line, len+.14, .188, len/2, .857, 0, .122);
      if (light) {
        const lantern = frame(line, 0, 0.85, 0);
        lampPost(lantern, 0, 0, 0.11);
        snowLayer(lantern,.26,.26,0,.413,0,.134,(u,v)=>-.48*Math.hypot(u,v));
      }
    }
    function steps(parent, x, z, angle, n, y) {
      const flight = frame(parent,x,y,z,angle), run = n * 0.32;
      for (let i = 0; i < n; i++) box(1.42, 0.08, 0.32, plank, 0, -0.04 - i * 0.18, 0.16 + i * 0.32, flight);
      for (let i=0; i<n; i++) snowLayer(flight,1.42,.32,0,-i*.18,.16+i*.32,.065);
      for (const sign of [-1,1]) {
        snowLayer(flight,.11,run,sign*.68,.93-.09*n,run/2,.067,(x,z)=>-z*.18/.32);
        for (const h of [-0.09,0.87]) box(0.1, 0.12, n * Math.hypot(0.18,0.32), railWood, sign * 0.68, h - 0.09 * n, run / 2, flight).rotation.x = Math.atan2(0.18,0.32);
        box(0.1, 0.87, 0.1, post, sign * 0.68, 0.4, 0.055, flight);
        box(0.1, 0.87, 0.1, post, sign * 0.68, 0.44 - 0.18 * n, run - 0.04, flight);
      }
    }
    // 서쪽 박공을 감싸는 ㄱ자 데크와 유리문 위 목재 차양 (forest-bldg-5).
    deck(a,-8.8,-6.8,-4.42,2.9,high); deck(a,-6.8,-3.25,-4.42,-2.6,high);
    rail(a,-8.73,-4.36,high,0,7.16,true); rail(a,-8.62,-4.36,high,5.37,0);
    rail(a,-8.62,2.8,high,1.82,0,true); steps(a,-3.25,-3.52,Math.PI/2,4,high);
    for (const z of [-2.1,2.1]) box(0.14, 2.61, 0.14, post, -8.5, high + 1.3, z, a);
    box(0.16, 0.16, 4.87, post, -8.5, high + 2.55, 0, a);
    for (let i = -6; i <= 6; i++) box(2.15, 0.13, 0.09, railWood, -7.87, high + 2.68, i * 0.39, a);
    // B동 공용 데크에서 네 단 내려오면 A동 바닥, 다시 세 단 아래가 자갈 통로다.
    const link=frame(a,0,forecourtY,0);
    deck(a,3.7,9.16,-5.82,-2.6,high); deck(a,6.8,9.16,-2.6,-1,high);
    rail(a,3.77,-5.75,high,5.32,0,true); rail(a,3.77,-5.64,high,0,1.4);
    rail(a,9.09,-5.64,high,0,2.48,true); rail(a,9.09,-1.06,high,-2.29,0);
    steps(a,3.7,-3.52,-Math.PI/2,4,high); steps(a,9.16,-2.42,Math.PI/2,4,high);
    deck(link,10.44,12.19,-5.82,-1,low);
    rail(link,10.51,-5.75,low,0,2.59); rail(link,10.51,-1.06,low,1.58,0);
    steps(link,11.19,-5.82,Math.PI,yardSteps,low);
    // 겨울 진입로 사진에서 현관 오른쪽 데크가 잔디에 닿는다. 끝은 난간 없이 연다.
    deck(hallA,-7.93,-6.8,-2.68,4.45,low);
    rail(hallA,-7.86,4.39,low,0,-5.49,true);
    steps(hallA,-7.93,-1.91,-Math.PI/2,yardSteps,low);
    pane(hallA,13.6,5.2,['left',-1.93,low+1.16,0.82,2.05,W.white,2,5,'forest']);
    for (const z of [-1.08,.82,2.72]) box(.16,low-.18,.16,post,-7.74,(low-.18)/2,z,hallA);
    // 돌배나무 광장. 돌판과 벤치, 피크닉 테이블이 놓인 낮은 나무 바닥.
    strip(a, 5.68, 1.8, 0.23, -3.52, 0, flatMat(stonePavers, 2.5, 1), 0.04);
    strip(a, 4.17, 3.54, 7.645, -7.59, 0, flatMat(stonePavers, 2, 1.5), 0.045);
    strip(link, 1.64, 1.82, 11.19, -6.73, 0, flatMat(stonePavers, 1, 1), .038);
    const pad = frame(a, 5.51, 0.105, -10.98);
    box(4.68, 0.1, 3.3, worn, 0, -0.05, 0, pad);
    snowLayer(pad,4.68,3.3,0,.004,0,.137);
    strip(pad, 4.68, 3.3, 0, 0, 0, M('#fff', {map:canvasTex(boards('#916b50','rgba(31,16,8,.5)'),1,18)}), 0.004);
    picnic(pad, 0, 0);
    for (const x of [5.92,7.34]) box(0.12, 0.48, 0.42, post, x, 0.27, -6.97, a);
    box(1.93, 0.095, 0.48, plank, 6.63, 0.55, -6.97, a);
    snowLayer(a,1.94,.49,6.63,.597,-6.97,.137);
    box(1.93, 0.21, 0.09, railWood, 6.63, 0.86, -6.74, a);
    for (const x of [5.92,7.34]) box(0.09, 0.43, 0.09, post, x, 0.74, -6.74, a);
    // 가지 끝에 수관이 붙은 공통 수목의 전체 폭을 기존 항공 배치의 약 12m에 맞춘다.
    specimen(g,-6.6,-4.4,1.06,'wildPear');
    for (let i = 0; i < 13; i++) {
      const t = 2 * Math.PI * i / 13;
      rock(a, 2.96 + 1.3 * Math.cos(t), 0.07, -7.58 + 1.3 * Math.sin(t), 0.36, 0.19, 0.31, i);
    }
    stoneEdge(a,4.1,-6.01,8,0.48); stoneEdge(a,-8.55,-4.64,13,0.39);
    // forest-lawn-01의 다듬은 생울타리. 위쪽 새잎은 겨울에 떨어지고 안쪽 잎과 잔가지가 남는다.
    const hedgeTips=foliageMaterial(seasonalLeaf('#91aa5e','#537940','#89803c'));
    const hedgeCore=foliageMaterial(seasonalLeaf('#667f3d','#355331','#74633d'));
    leafCycle.get(hedgeCore).snow='#655d48';
    let hedgeSeed=18397;
    const shoot=()=> (hedgeSeed=hedgeSeed*16807%2147483647)/2147483647;
    // 잎 무리마다 눈이 얹히고 가장자리로 처지도록 아래쪽이 조금 납작한 한 형상을 공유한다.
    const powder=new THREE.SphereGeometry(1,8,5);
    const vertices=powder.attributes.position;
    for(let i=0;i<vertices.count;i++) {
      const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
      const r=1+.083*Math.sin(x*4.7+z*3.3)*Math.cos(z*4.9-y);
      vertices.setXYZ(i,x*r,y*(y<0 ? .62 : 1)+.108*Math.sin(x*4+z*2),z*r);
    }
    powder.computeVertexNormals();
    function hedge(parent,x,z,rx,rz,h,root=0) {
      const plant=frame(parent,x,root,z,.26*(shoot()-.5));
      const tall=(h-root)*(.92+.15*shoot());
      const base=V(0,-.046,0), fork=V(.03*(shoot()-.5),tall*.38,0);
      limb(plant,base,fork,.029);
      const inner=crown(plant,V(0,tall*.53,0),rx*.84,tall*.43,hedgeCore,TG.tuft);
      inner.scale.z=rz*.87;
      function snowTuft(tip,w,d,height) {
        const tuft=new THREE.Mesh(powder,C.snow);
        tuft.scale.set(w,height,d);
        tuft.position.copy(tip);
        tuft.rotation.set(.28*(shoot()-.5),.86*(shoot()-.5),.32*(shoot()-.5));
        tuft.receiveShadow=true; plant.add(tuft);
      }
      for (let j=0;j<7;j++) {
        const t=j*2.4+.37*shoot(), r=j ? .49+.22*shoot() : .09;
        const twig=V(rx*r*Math.cos(t),tall*(.88-r*.31+.19*(shoot()-.5)),rz*r*Math.sin(t));
        const end=twig.clone().add(radial(t+.31,rx*.22,tall*(.06+.15*shoot())));
        limb(plant,fork,twig,.014);
        limb(plant,twig,end,.007);
        const part=new THREE.Mesh(TG.sprig,j%3===1 ? hedgeCore : hedgeTips);
        part.position.copy(twig);
        part.scale.set(rx*.62,tall*(.26+.075*shoot()),rz*.68);
        part.rotation.set(.48*(shoot()-.5),t,.52*(shoot()-.5));
        plant.add(shade(part));
        const top=twig.clone().lerp(end,.63);
        const w=.385+.278*shoot();
        snowTuft(top,rx*w,rz*(w+.07),.068+.079*shoot());
        if (j===2 || j===5) {
          const sprout=end.clone().add(radial(t-.72,rx*.16,tall*(.1+.07*Math.cos(t))));
          limb(plant,end,sprout,.005);
        }
        if(j%2) {
          const low=twig.clone().multiply(V(1.25,.77,1.27));
          limb(plant,twig,low,.007);
          snowTuft(low,rx*.28,rz*.33,.044+.038*shoot());
        }
      }
    }
    // 데크 앞쪽에 새로 추가된 잎의 회전값이 다른 수목 배치에 영향을 주지 않게 한다.
    const beforeHedges=seed;
    for (const [x,z,n] of [[4.06,-6.16,8],[-8.52,-4.83,13]]) {
      for (let i=0;i<n;i++) hedge(a,x+i*.75,z,.46,.319,.855+.029*Math.sin(i),.21);
    }
    seed=beforeHedges;
    rock(a, 2.56, 0.38, -11.45, 0.82, 1.18, 0.72, 2);
    // 석축 끝, 현관 오른쪽 돌계단. 주차장부터 마당까지 매 단을 따로 쌓는다.
    const stairZ=stoneLip+1.14;
    for (let i=0;i<yardSteps;i++) {
      const x=lawnEnd+.38*(i+.5), top=.018+forecourtY*i/yardSteps;
      const h=top-forecourtY;
      box(.38,h-.07,1.72,stone[1],x,top-(h+.07)/2,stairZ,a);
      box(.402,.07,1.76+.033*Math.sin(2*i),stone[i%2?2:0],x+.011,top-.035,stairZ,a);
      snowLayer(a,.402,1.76,x+.011,top,stairZ,.076);
      rock(a,x,top-.2,stoneLip+.03,.39,.25,.35,i);
    }
    // 낮은 연결 계단 옆의 절토면은 돌로 마감한다.
    for(let i=0;i<4;i++) rock(a,10.01,-.27,-5.72-i*.54,.33,.32,.41,i);
    // forest-deck-02와 forest-lawn-01에서 목재 문틀은 B동 맞은편 잔디와 같은 높이다.
    // forest-birch-pergola-06에 보이는 돌축대는 흙길 쪽 한 면에만 드러난다.
    const per = frame(a,arborX,0,arborZ);
    per.name='잔디마당 목재 문틀';
    box(4.64,.054,4.06,stone[1],0,.002,0,per);
    for (let i=0;i<24;i++) box(4.54,.041,.163,i%4?worn:plank,0,.043,(i-11.5)*.167,per,false);
    snowLayer(per,4.57,4.03,0,.064,0,.111);
    const fence=-1.91;
    for (const x of [-2.12,-1.06,0,1.06,2.12]) {
      for (const z of [fence,-fence]) {
        box(.185,.105,.19,C.dark,x,.112,z,per);
        box(.133,2.14,.133,railWood,x,1.22,z,per);
      }
      box(.14,.16,4.02,railWood,x,2.31,0,per);
      snowLayer(per,.156,4.05,x,2.39,0,.104);
    }
    for (const h of [.29,1.06]) box(4.36,.108,.089,railWood,0,h,fence,per);
    for (const sign of [-1,1]) box(1.23,.114,.091,post,sign*1.59,.66,fence,per).rotation.z=sign*.62;
    // 문틀 아래 석축부터 구상나무 화단 맞은편까지 같은 방향으로 잇는다.
    const wallBlocks=35, wallLength=wallBlocks*.68;
    const wallCenter=lawnEnd-wallLength/2;
    box(wallLength,.85,.43,stone[1],wallCenter,-.45,stoneLip,a);
    for (let i=0;i<wallBlocks;i++) {
      const x=lawnEnd-wallLength+(i+.5)*.68, shift=.05*Math.sin(i*5.2);
      rock(a,x,-.58+shift,stoneLip-.19,.51,.44-shift,.36,i);
      rock(a,x+.13,-.26+shift,stoneLip-.19,.49,.32-shift,.32,i+1);
      box(.68,.09,.47,stone[i%3],x,-.014,stoneLip,a);
    }
    snowLayer(a,wallLength+.03,.475,wallCenter,.03,stoneLip,.126);
    for (const u of [-8.16,-7.31,-6.46,-5.61,-4.76,-3.91])
      for (const sign of [-1,1]) hedge(a,u,stoneLip+1.18+sign*.31,.49,.35,.685);
    forestTrail(a);
    function grove(u,v,s) { birch(a,u,v,s,forestGrade(u,v)); }
    for (let i=0; i<10; i++) for (const sign of [-1,1]) {
      const u=-14.55-1.16*i+.15*Math.sin(i*5+sign);
      grove(u,birchLane+sign*(1.97+.16*Math.cos(i*4)),1.05+i%3*.12);
    }
    for (const [u,v] of [[-13.04,-21.73],[-11.92,-21.42],[-10.18,-21.37],[-8.04,-22.61],[-8.12,-25.97]])
      grove(u,v,.93);
    [[-31,-3],[-30,2],[-25.5,1],[-23.6,5],[-17.6,10.5],[-13.2,13.1],[-10.1,13.6],[-6.4,18.1],[-.5,18.6],[3.2,16.4],[15.9,5.8],[15,1],[14,8],[16,-4],[18,2],[20,10],[23,-5],[22,16]]
      .forEach(([x,z],i) => conifer(g,x,z,1.18 + i % 3 * 0.17));
    [[-26,8],[-30,11],[-31,6],[-22,11],[-23,15],[-19,17],[8,15],[10,12],[15.1,-2],[16.6,-6],[14,-10],[17,-12],[20,-14],[23,-9]]
      .forEach(([x,z],i) => birch(g,x,z,0.89 + i % 3 * 0.12));
    [[-24,3],[-5,13],[2,17],[14,15],[24,5],[20,-7],[22,-16],[26,-13]].forEach(([x,z]) => larch(g,x,z,1.11));
    [[-15,12],[-2.45,14.8],[11.6,9],[14,4],[22,1],[18,-17]].forEach(([x,z]) => decid(g,x,z,0.95));
    [[-9.22,-4.82],[1.39,-7],[4.4,-6.6],[8.68,-6.62],[8.27,-11.8]].forEach(([x,z]) => lampPost(a,x,z,0.38));
    // 길의 끝은 수목과 낮은 둔덕에 가려지게 두고 좌우로 어린 나무와 풀을 심는다.
    mound(g,-32.6,-18,1.54,2.1,5.7);
    [[-32.3,-11.8],[-32,-15.8],[-31,-19.8],[-30.7,-22],[-30.7,-27.7],[-26.3,-28.8]].forEach(([x,z],i)=>conifer(g,x,z,.97+i%3*.1));
    for (let i=0; i<46; i++) {
      const u=-14.84-grain()*10.72, v=i%3 ? -16.54+grain()*12.43 : -22.35-grain()*3.58;
      if (a.position.z + u*Math.sin(.37)+v*Math.cos(.37)>-29.9 && a.position.x + u*Math.cos(.37)-v*Math.sin(.37)>-33.5)
        grove(u,v,.9+grain()*.53);
    }
    for (let i=0; i<19; i++) {
      const u=-17.95-grain()*4.21;
      birch(a, u, -1.2+grain()*4.7, .95+grain()*.42);
    }
    for (const [x,z] of [[-30,15],[-25,17],[-21,17],[-15,18],[-10,17],[-5,17],[1,18],[7,17],[15,14],[22,10]]) {
      conifer(g,x,z,1.14+grain()*.63);
    }
    // 길 안으로 들어오던 자작나무를 잔디와 숲의 경계에 모은다.
    for (const [u,v] of [[-14.81,-14.9],[-14.64,-11.78],[-14.23,-8.94],[-14.61,-6.83]])
      grove(u,v,.87+.09*Math.cos(v));
    for (const [x,z] of [[6.9,-23.8],[16,-17],[18,-21],[21,-16]]) {
      birch(g,x,z,.87+grain()*.3);
    }
    // 북쪽 가장자리의 혼효림은 구상나무 뒤로 물린다. 기존 숲의 수량과 난수 순서는 유지한다.
    for (const [x,z,s] of [[-11.8,-24.7,.92],[-4.1,-28.5,1.06],[.7,-27,1.21],[5.8,-20.4,1.04]])
      conifer(g,x,z,s);
    for (const [x,z,s] of [[-7.3,-29.2,1.24],[-2.45,-27.6,1.28],[2.1,-25.7,1.3],[3.65,-25.78,1.44]])
      decid(g,x,z,s);
    const understory = seasonalLeaf('#90aa57','#476b3a','#967339');
    for (const [x,z] of [[-32,-17.6],[-30.9,-19.8],[-31.6,-15.1],[-31,-5],[-29,-1]])
      decid(g,x,z,1.46,H(g,x,z),understory);
    // 길 끝 낮은 가지와 어린 전나무 사이로 먼 숲의 일부만 보인다.
    for (let i=0;i<13;i++) {
      const z=-24.6+i*1.25, x=-33.25+.49*Math.sin(i*4.5);
      conifer(g,x,z,.44+.24*Math.cos(i*2.13)**2);
    }
    // 길 끝의 낮은 덤불과 가는 줄기가 이어지도록 빈틈을 메운다.
    for (let i=0; i<8; i++) {
      const x=-25.54-.26*i, z=birchLane+(i%2 ? 1 : -1)*(1.88+.32*Math.cos(i*4));
      grove(x,z,.86+.07*(i%4));
    }
    // pf-fo-spring과 pf-fo-winter의 어린 구상나무 밭. 배치도의 B동 장변과
    // 돌축대에 평행한 열을 유지하고, about-wide-forest의 자란 줄기 간격으로 근사한다.
    function firGarden() {
      const u=.5, v=birchLane-2.4, across=8, deep=4, step=1.82, pitch=2.12;
      const width=14.25, depth=7.75;
      const bed=frame(a,u,0,v);
      bed.name='구상나무숲';
      const level=(x,z)=>forestGrade(u+x,v+z);
      for (let j=0;j<deep;j++) for (let i=0;i<across;i++) {
        const x=(i-(across-1)/2)*step, z=-pitch*j;
        const size=.98+.074*Math.sin(4*i+1.8*j)+.049*Math.cos(1.5*i+4*j);
        koreanFir(bed,x,z,size,level(x,z));
      }
      // 어린 나무는 현관 데크 끝의 작은 흙섬에 두어 계단과 주차 동선을 비운다.
      const island=frame(hallA,-7.49,0,-3.38);
      const earth=new THREE.Mesh(TG.drift,C.soil);
      earth.scale.set(.83,.14,.69); earth.position.y=-.014; earth.receiveShadow=true; island.add(earth);
      koreanFir(island,0,0,.205,.082);
      for (let i=0;i<9;i++) rock(island,.69*Math.cos(.7*i),.05,.57*Math.sin(.7*i),.17,.11,.14,i);

      // 비탈의 흙과 낙엽은 마당 잔디와 같은 높이 함수를 쓴다.
      const floor=new THREE.PlaneGeometry(width,depth,64,34);
      floor.rotateX(-Math.PI/2); floor.translate(0,0,-pitch*(deep-1)/2);
      const p=floor.attributes.position, uv=floor.attributes.uv;
      for (let i=0;i<p.count;i++) {
        const x=p.getX(i), z=p.getZ(i);
        p.setY(i,level(x,z)+.018); uv.setXY(i,x*.52,z*.52);
      }
      floor.computeVertexNormals();
      const litter=new THREE.Mesh(floor,M('#70583f',{map:turf,flatShading:false}));
      litter.receiveShadow=true; bed.add(litter);

      // 수키와 한 단면을 일곱 겹으로 포갠다. 밝은 테두리와 안쪽 그늘, 맨 위의 둥근 등을
      // 한 형상에 담아 구상나무 두 면의 기와를 batchPlot에서 한 번에 그린다.
      const pos=[], tint=[], index=[], seg=8, rows=7;
      function arc(y,z,r,light) {
        const n=pos.length/3;
        for (let i=0;i<=seg;i++) {
          const t=i*Math.PI/seg;
          pos.push(-r*Math.cos(t),y+.64*r*Math.sin(t),z);
          tint.push(light,light*.985,light*.95);
        }
        return n;
      }
      function band(bottom,top) {
        for (let i=0;i<seg;i++) {
          const b=bottom+i,t=top+i;
          index.push(b,b+1,t,t,b+1,t+1);
        }
      }
      const stack=.054*(rows-1), radius=.124;
      let previous;
      for (let i=0;i<rows;i++) {
        const y=.054*i, z=.16-.002*i;
        const lip=arc(y,z,radius,1.12+.16*Math.cos(i*3.1));
        const edge=arc(y-.019,z,radius-.005,.72);
        const recess=arc(y-.054,z-.042,radius,.17);
        band(edge,lip); band(recess,edge);
        if (i) band(previous,recess);
        previous=lip;
      }
      const back=arc(stack,-.16,radius,.63);
      band(previous,back); band(back,arc(-.17,-.16,radius,.25));
      for (const side of [-radius,radius]) {
        const n=pos.length/3;
        for (const [y,z] of [[-.07,-.16],[-.07,.15],[stack,-.16],[stack,.15]]) {
          pos.push(side,y,z); tint.push(.46,.46,.46);
        }
        index.push(n,n+1,n+2,n+2,n+1,n+3);
      }
      const tiles=new THREE.BufferGeometry();
      tiles.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      tiles.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
      tiles.setIndex(index); tiles.computeVertexNormals();
      const clay=M('#62676a',{vertexColors:true,side:THREE.DoubleSide,flatShading:false});
      function edging(x,z,count,turn,parent=bed,base=level) {
        const line=frame(parent,x,0,z,turn);
        const h=t=>base(x+Math.cos(turn)*t,z-Math.sin(turn)*t);
        for (let i=0;i<count;i++) {
          const t=(i-(count-1)/2)*.25;
          const m=new THREE.Mesh(tiles,clay);
          m.position.set(t,h(t)-.009,.004*Math.sin(i*3));
          m.scale.y=1+.026*Math.sin(i*2.1); line.add(shade(m));
        }
        snowLayer(line,.25*count,.307,0,stack+.058,0,.084,(t,d)=>h(t)+.014*Math.cos(t*8*Math.PI)-.34*d*d);
      }
      edging(0,.68,width/.25,0);
      edging(width/2-.16,.52-depth/2,depth/.25,Math.PI/2);

      // A동 뒤 자갈길에 면한 기단의 기와와 자연석.
      edging(0,-2.57,54,Math.PI,hallA,()=>0);
      for (let i=0;i<26;i++)
        rock(hallA,6.5-i*.52,.06,-2.79+.05*Math.cos(i),.33,.13+.04*Math.sin(4*i),.23,i);
      rock(hallA,6.79,.12,-2.96,.58,.36,.41,3);
      // 주차장과 현관 상판 사이로 보이는 기와와 낮은 생울타리. 돌계단 앞은 비운다.
      const border=frame(hallA,-8.21,0,.88,-Math.PI/2);
      edging(0,.35,16,0,border,()=>0);
      for(let i=0;i<8;i++) hedge(border,(i-3.5)*.5,0,.307,.245,.568);

      // 기와 뒤, 나란히 심은 줄기 사이의 낮은 평벤치.
      const seat=frame(bed,3*step,level(3*step,-pitch/2),-pitch/2,Math.PI/2);
      for (const x of [-.63,.63]) {
        for (const z of [-.15,.15]) box(.085,.396,.084,post,x,.189,z,seat);
        box(.1,.078,.47,post,x,.355,0,seat);
      }
      box(1.32,.083,.065,post,0,.22,0,seat);
      for (const z of [-.167,0,.167]) box(1.78,.056,.156,worn,0,.422,z,seat);
      snowLayer(seat,1.79,.49,0,.45,0,.094);
    }
    // 다른 장소의 수목과 고양이 경로가 구상나무 추가에 따라 바뀌지 않게 한다.
    const previousSeed=seed;
    firGarden();
    seed=previousSeed;
    // 광장의 돌배나무 아래는 뿌리 사이로 드러난 흙과 잘게 부서진 자갈이 섞여 있다.
    const duff = new THREE.MeshBasicMaterial({
      map:softTexture('rgba(93,67,39,.55)','rgba(102,85,56,0)'), transparent:true, depthWrite:false
    });
    strip(a,4.6,4.1,2.96,-7.58,.19,duff,.011);
    for (let i=0;i<104;i++) {
      const angle=i*2.4, r=.49+1.15*fleck(), size=.023+.056*fleck();
      rock(a,2.96+r*Math.cos(angle),.006,-7.58+r*.94*Math.sin(angle),size,size*.45,size*.69,i);
    }
    const grass = seasonalLeaf('#91ab54','#63863b','#a48245');
    const blades = [], tones = [];
    for (let i=0;i<17;i++) {
      const a=i*2.4, u=.64*Math.cos(a), v=.64*Math.sin(a), h=.52+fleck()*.58;
      blades.push(u*.47,0,v*.47,u*.47+.11,0,v*.47+.11,u,h,v);
      tones.push(.42,.42,.38, .53,.53,.45, 1.4,1.4,1.1);
    }
    const clump = new THREE.BufferGeometry();
    clump.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));
    clump.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
    clump.computeVertexNormals(); grass.side=THREE.DoubleSide;
    for (let i=0; i<240; i++) {
      const x=-1.25-grain()*23.4, side = i%2 ? -1 : 1;
      const z=birchLane+side*(1.26+grain()*.64);
      crown(a,V(x,forestGrade(x,z)+.01,z),.19+grain()*.26,.09+grain()*.23,grass,clump);
    }
    // 사진에서 보이는 자리별 풀 무리. 돌과 목재 바닥 쪽으로는 번지지 않게 한다.
    for (const [x,z,r,n] of [[2.35,-9.21,.42,18],[1.59,-11.26,.72,28],[-2.15,-12.68,.79,33],
      [9.64,-9.78,.7,29],[-5.18,-5.32,.45,18],[-1.82,-5.05,.31,20],[-13.16,-12.39,.73,47]]) {
      for (let i=0;i<n;i++) {
        const angle=i*2.4, dist=r*Math.sqrt(fleck()), h=.16+fleck()*.22;
        const patch=new THREE.Mesh(clump,grass);
        patch.scale.set(.24,h,.22); patch.rotation.y=angle;
        patch.position.set(x+dist*Math.cos(angle),.011,z+.62*dist*Math.sin(angle));
        patch.receiveShadow=true; a.add(patch);
      }
    }
    // 길 양쪽의 떨어진 잎은 지면을 따라 눕혀, 줄기 사이의 시야가 열리게 한다.
    const litter = seasonalLeaf(null,null,'#efd484'), fallen = [], tints = [];
    for (let i=0;i<3750;i++) {
      const u=-1-fleck()*23.65, v=birchLane+(i%2 ? 1 : -1)*1.75*Math.sqrt(fleck());
      const h=forestGrade(u,v)+(Math.abs(v-birchLane)<1.33 ? .02 : .008);
      const size=.036+fleck()*.058, dx=Math.cos(i)*size, dz=Math.sin(i)*size, tone=.36+fleck()*.84;
      fallen.push(u-dx,h,v-dz, u-dz*.6,h+.007,v+dx*.6, u+dx,h,v+dz);
      for(let j=0;j<3;j++) tints.push(tone,tone*.67,tone*.3);
    }
    const leaves = new THREE.BufferGeometry();
    leaves.setAttribute('position',new THREE.Float32BufferAttribute(fallen,3));
    leaves.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
    leaves.computeVertexNormals();
    const leafBed = new THREE.Mesh(leaves,litter); leafBed.receiveShadow = true; a.add(leafBed);
    // A동 바깥 긴 벽을 돌아 두 동 뒤편으로 들어가는 자갈 통로.
    const backEdge=[];
    for (let u=22;u>=-9;u--) backEdge.push([u,rearToe(u)-.14]);
    gravelDrive(a,[[17,-15.8],[21,-15.5],[22.4,-8],[22,-1],...backEdge,
      [-9,2.38],[6.65,2.36],[6.79,-.96],[16.85,-1],[17.65,-1.1],[17.23,-9]],
      -10,-18,'gravel',2.2,.025,forestGrade);
    const savedSeed=seed;
    for (let i=0;i<49;i++) {
      const u=-9.3+i*.65+.13*rand(), v=rearToe(u)-.06+.25*rand();
      rock(a,u,forestGrade(u,v)+.055,v,.29+.26*rand(),.15+.22*rand(),.24+.21*rand(),i);
    }
    for (let i=0;i<360;i++) {
      const u=-11+33*rand(), shrub=i%3===0;
      const v=rearToe(u)+(shrub ? 1.48+4.9*rand() : .14+3.85*rand());
      const w=shrub ? .56+.87*rand() : .25+.51*rand();
      crown(a,V(u,forestGrade(u,v)-.04,v),w,w*(.56+.32*rand()),shrub?understory:grass,shrub?TG.tuft:clump);
    }
    // 등성이 소나무는 밑동을 길게 드러내고 위에서 옆으로 가지를 펼친다.
    for (const [u,v,s,lean] of [[-4,12.8,.99,-.6],[5.6,12.5,.86,.35],[11,9.3,1.11,.95],[16,8.6,.91,-.36]]) {
      const pine=frame(a,u,forestGrade(u,v),v);
      pine.scale.setScalar(s);
      const bend=V(lean*.33,2.95,-.14), fork=V(lean,5.24,.05);
      limb(pine,V(0,-.21,0),bend,.23);
      limb(pine,bend,fork,.16);
      limb(pine,fork,V(lean,8.5,0),.116);
      for (let j=0;j<18;j++) {
        const t=j/17, angle=j*2.4+u;
        const base=V(lean,5.28+t*2.88,0);
        const tip=base.clone().add(radial(angle,(2.05+.57*rand())*(1-t*t),.36+.39*rand()));
        limb(pine,base,tip,.063-.031*t);
        crown(pine,tip,1.12+.41*rand(),.58+.28*rand(),C.conifer,TG.foliage);
      }
    }
    seed=savedSeed;
    for (const [x,z] of [[2.96,-7.58],[6.62,-6.95],[5.54,-10.98]]) contact(a,x,z,3.23,2.27,z < -9 ? .11 : .05);
    // 돌배나무 밑의 상향등과 박공, 데크 단차 아래의 조명.
    pointLight(a,3.76,1.03,-8.18,15,'#ffc176',10);
    pointLight(a,8.92,2.23,-3.52,14);
    pointLight(hallA,-8.28,2.36,-.91,17);
    pointLight(a,-8.22,2.91,-.45,18);
    pointLight(a,-3.39,1.48,-5.56,9,'#ffbb6b',8);
    pointLight(per,1.87,1.45,1.82,6,'#ffcd84',8);
  }
  // spaceon-int-1 기준으로 채광창 아래의 닳은 콘크리트와 한 단 높은 홀을 나눈다.
  function hallFinish(site,timber,zinc) {
    const concrete = canvasTex((ctx,n)=>{
      ctx.fillStyle='#c6bca8'; ctx.fillRect(0,0,n,n);
      for (let i=0; i<530; i++) {
        const x=n*grain(),y=n*grain(),r=4+66*grain();
        const fade=ctx.createRadialGradient(x,y,0,x,y,r);
        fade.addColorStop(0,grain()>.54?'#62432b21':'#fcf5e524');
        fade.addColorStop(1,'#b0967200');
        ctx.fillStyle=fade; ctx.fillRect(x-r,y-r,r*2,r*2);
      }
      flecks(ctx,n,13100,1.5);
      ctx.fillStyle='#433b334d';ctx.fillRect(0,0,n,1.6); ctx.fillRect(0,0,1.6,n);
      ctx.fillStyle='#f7f0e259';ctx.fillRect(0,n-2,n,2); ctx.fillRect(n-2,0,2,n);
    },1,7,512);
    const finish=M('#f8f3e9',{roughness:.61,map:concrete,bumpMap:concrete,bumpScale:.014});
    strip(site,1.72,12.06,3.47,.85,0,finish,.143);
    const inside=concrete.clone();inside.repeat.set(2,6);
    const floor = M('#e0dbd0',{map:inside,roughness:.52});
    strip(site,3.96,12.03,6.29,.85,0,floor,.257);
    box(.035,.126,12.03,timber,4.29,.2,.85,site,false);
    box(.072,.021,12.03,zinc,4.29,.263,.85,site,false);
    const panel=M('#e2ded1'), track=M('#343333');
    // 뒷벽과 끝벽 몰딩, 흰색 가벽과 검정 조명 레일.
    box(.04,.086,11.94,timber,8.265,.294,.85,site,false);
    box(4.12,2.58,.12,panel,6.19,1.53,-5.11,site);
    box(3.72,2.59,.08,panel,6.29,1.54,6.86,site);
    box(1.49,2.44,.043,W.white,3.43,1.41,6.87,site);
    box(1.26,2.18,.052,track,3.42,1.267,6.843,site,false);
    box(1.13,2.08,.053,zinc,3.42,1.26,6.806,site,false);
    for (const x of [3.68,7.53]) {
      box(.041,.054,11.86,track,x,2.605,.85,site,false);
      for (const z of [-4.16,-1.22,1.55,4.72]) {
        box(.039,.1,.045,track,x,2.55,z,site,false);
        const head=new THREE.Mesh(new THREE.CylinderGeometry(.051,.065,.147,10),track);
        head.position.set(x,2.46,z); head.rotation.z=-.4; site.add(head);
        const face=new THREE.Mesh(new THREE.CircleGeometry(.05,12), C.lamp);
        face.position.set(x-.029,2.391,z); face.rotation.set(Math.PI*.5,-.4,0,'YXZ');
        site.add(face);
      }
    }
    for (const z of [-4.98,-1.72,1.04,3.8,6.55]) {
      contact(site,4.08,z,.53,.62,.146);
      contact(site,4.36,z,.66,1.14,.258);
      box(.206,.048,.206,zinc,4.08,.183,z,site,false);
    }
    // 천창 아래 밝은 바닥에서 올라오는 반사광을 실내에만 보탠다.
    timber.emissive.set('#77492d'); timber.emissiveIntensity=.095;
    const bounce = new THREE.PointLight('#ffe2bb',2.75,6.4,2);
    bounce.position.set(3.51,1.84,.06); site.add(bounce);
  }
  function buildSpaceOn() {
    // 기존 항공 배치와 마당 범위는 유지. 창호·포장·가구는 spaceon-ext-1~5, int-1·4·7 기준.
    const PW = 83, PD = 76, offset = 11.5, g = plot('spaceon', PW, PD, 'paving', offset);
    const clip = clipper('spaceon', PW, PD, offset), cRoad = clip(roadMat), cWater = clip(waterMat);
    const group = (parent, x, y, z, rot = 0) => {
      const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.y = rot; parent.add(o); return o;
    };
    // 임영로와 평행한 긴 변, 제방길 쪽 골목을 향한 대문. 카메라와 해 방향의 북쪽을 맞춘다.
    const site = group(g, -2, 0, -4, 2.13);
    const ochre = M('#e9a234'), pine = joinery('#b75e37'), iron = M('#8b4d32'), zinc = M('#a6aaa9', { metalness: 0.22, roughness: 0.56 });
    const lintel = joinery('#b35a33',false), timber = joinery('#594034'), ashlar = M('#888581'), chalk = M('#dddcd5');
    const rod = (parent, a, b, r, mat, cast = false) => {
      const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), v = q.clone().sub(p);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, v.length(), 8), mat);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
      m.position.lerpVectors(p, q, 0.5); if (cast) shade(m); else m.receiveShadow = true; parent.add(m);
    };

    // 서로 직각인 두 장씩 번갈아 놓은 벽돌과, 담·창호 앞 자갈 띠.
    const pavers = canvasTex((ctx, n) => {
      const d = n / 8, tones = ['#b65b41', '#b95e47', '#b35a42', '#af533e', '#bd6146'];
      ctx.fillStyle = '#67392f'; ctx.fillRect(0, 0, n, n);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) for (let k = 0; k < 2; k++) {
        const w = (i + j) % 2 ? d / 2 : d, h = 1.5 * d - w;
        ctx.fillStyle = tones[(i * 7 + j * 3 + i * j + k) % tones.length];
        const x=i*d+k*(d-w), y=j*d+k*(d-h);
        ctx.fillRect(x+.86,y+.86,w-1.72,h-1.72);
        ctx.fillStyle='#ffdcab49'; ctx.fillRect(x+1,y+1,w-2,1.14); ctx.fillRect(x+1,y+1,1,h-2);
        ctx.fillStyle='#582d1f4c'; ctx.fillRect(x+1,y+h-2,w-2,1);
        for(let m=0;m<22;m++){
          ctx.fillStyle=m%2 ? '#ffcd921c':'#52211322';
          ctx.fillRect(x+(w-2)*(.5+.48*Math.sin(i*122+j+m*43)),y+(h-2)*(.5+.49*Math.cos(j*15+k*2+m*7)),1.3,1);
        }
      }
    }, 4, 4, 512);
    const court = M('#ffffff', { map: pavers, bumpMap:pavers, bumpScale:.013, roughness:.86, name: 'court' });
    strip(site, 11.9, 11.8, -2.35, 1.1, 0, court, 0.04);
    // 처마 밑과 대문에서 홀로 들어가는 동선엔 벽돌이 드러난다.
    snowLayer(site,10.65,11.86,-2.99,.046,1.09,.123,(x,z) =>
      .036*drift(x,z) - .196*(1-THREE.MathUtils.smoothstep(Math.abs(z-1+.18*x),.45,1.18))
        - .13*THREE.MathUtils.smoothstep(Math.abs(z),4.97,5.94));
    const gravel = groundMat('gravel');
    [[11, 1.6, -2.9, -4.45], [0.86, 9.5, 2.15, 1.1], [11, 1.42, -2.9, 6.24],
      [1.3, 2.2, -7.72, 4.45], [1.6, 3.1, -7.56, -2.1]].forEach(([w, d, x, z], i) => strip(site, w, d, x, z, 0, gravel, 0.05 + i * 0.003));
    for(const z of [-3.65,5.53]) box(8.56,.052,.087,W.picnic,-2.55,.046,z,site,false);
    box(.088,.052,9.21,W.picnic,1.72,.046,.94,site,false);
    box(0.65, 0.036, 0.65, ashlar, -3.72, 0.047, -2.38, site, false);
    for (let i = 0; i < 8; i++) box(0.52, 0.01, 0.038, C.dark, -3.72, 0.07, -2.61 + 0.066 * i, site, false);

    // 노란 동. 출입문 왼쪽 후퇴한 벽과 외부 철제 계단, 얇은 파라펫 안쪽의 옥상.
    const yellow = group(site, 1.42, 0, -7.5);
    box(14.16, 2.93, 4.5, ochre, 0, 1.465, 0, yellow);
    box(2.84, 2.93, 3.36, ochre, -7.08, 1.465, -8.07, site);
    box(17.1, 0.2, 4.67, ochre, 0, 2.98, -7.46, site);
    box(16.76, 0.08, 4.32, roofMat('#b9b39e'), 0, 3.11, -7.46, site);
    snowLayer(site,16.76,4.32,0,3.15,-7.46,.165);
    snowLayer(site,16.74,.172,0,3.4,-9.68,.094);
    snowLayer(site,10.16,.172,-1.72,3.4,-5.23,.093);
    snowLayer(site,2.45,1.88,-4.75,4.205,-7.84,.145);
    for (const x of [-8.45, 8.45]) box(0.17, 0.34, 4.65, ochre, x, 3.23, -7.46, site);
    box(16.74, 0.34, 0.17, ochre, 0, 3.23, -9.68, site);
    box(0.31, 0.34, 0.17, ochre, -8.22, 3.23, -5.23, site);
    box(10.16, 0.34, 0.17, ochre, -1.72, 3.23, -5.23, site);
    box(5.01, 0.18, 0.17, ochre, 5.86, 3.14, -5.46, site);
    const red = M('#b84d39');
    box(2.35, 0.98, 1.78, red, -4.75, 3.64, -7.84, site);
    box(2.46, 0.09, 1.87, roofMat('#963d2d'), -4.75, 4.16, -7.84, site);
    windows(yellow, 14.16, 4.5, [['front', -3.94, 1.68, 1.62, 1.21, W.white, 2], ['front', -0.98, 1.68, 1.8, 1.21, W.white, 2]]);
    box(1.14, 2.32, 0.09, W.door, -4.62, 1.18, -5.21, site);
    box(0.94, 1.28, 0.04, C.glass, -4.62, 1.72, -5.15, site, false);
    box(0.08, 0.28, 0.1, zinc, -4.21, 1.03, -5.11, site, false);
    box(1.2, 2.23, 0.08, W.white, 3.38, 1.24, -5.21, site);
    box(1.7, 0.2, 3.08, ashlar, -7.4, 0.15, -2.22, site);
    for (const x of [-7.96, -6.91]) {
      rod(site, [x, 0.25, -1.98], [x, 3.14, -5.15], 0.067, iron, true);
      rod(site, [x, 1.04, -1.98], [x, 3.94, -5.15], 0.043, iron, true);
      for (const t of [0, 0.5, 1]) rod(site, [x, 0.25 + 2.89 * t, -1.98 - 3.17 * t], [x, 1.04 + 2.9 * t, -1.98 - 3.17 * t], 0.033, iron);
    }
    for (let i = 1; i <= 12; i++) box(1.08, 0.06, 0.28, iron, -7.435, 0.22 + 2.9 * i / 12, -1.98 - 3.17 * i / 12, site);
    box(4.32, 0.12, 0.68, C.soil, -1.88, 0.1, -4.13, site, false);
    for (const z of [-4.48, -3.78]) box(4.46, 0.19, 0.1, W.picnic, -1.88, 0.15, z, site);
    [-3.14, -1.92, -0.64].forEach((x, i) => birch(site, x, -4.13, 0.33 + i * 0.018, 0.13));

    // 한옥의 ㄱ자 외벽과 안마당. 홀은 앞면을 열어 창가에서 안쪽까지 보인다.
    box(17, 3, 4.5, C.white, 0, 1.5, 9.2, site);
    box(0.2, 3, 12.2, C.white, 8.4, 1.5, 0.85, site);
    box(5.7, 0.14, 12.2, M('#b1a89a'), 5.45, 0.07, 0.85, site);
    for (const z of [-4.98, -1.72, 1.04, 3.8, 6.55]) {
      box(0.18, 2.86, 0.18, timber, 4.08, 1.57, z, site);
      box(4.44, 0.22, 0.16, timber, 6.21, 2.81, z, site);
    }
    hallFinish(site,timber,zinc);
    const south = group(site, 0, 0, 9.2);
    pane(south, 17, 4.5, ['back', 1.57, 1.69, 1.48, 0.99, W.dark, 2]);
    // 임영로 사진 속 창과 목재 판벽, 흰 인방. 골목으로 접히는 모서리까지 이어진다.
    const cedarTrim = joinery('#c2874d',false), darkBand = M('#302e34'), flashing = M('#636268');
    // 얇은 세로 골은 밉맵으로 거리에 따라 섞이게 하고 두꺼운 모서리와 상하 후레싱만 돌출시킨다.
    const foldedSheet = canvasTex((ctx,n)=>{
      const pat=ctx.createLinearGradient(0,0,n,0);
      for(const [u,c] of [[0,'#aaa49f'],[.025,'#b3aca6'],[.075,'#ede9e5'],[.15,'#dbd5cf'],
          [.76,'#d6d0c9'],[.94,'#d0cac5'],[.98,'#aaa49f'],[1,'#aaa49f']])pat.addColorStop(u,c);
      ctx.fillStyle=pat;ctx.fillRect(0,0,n,n);
      const sheen=ctx.createLinearGradient(0,0,0,n);
      for(const [u,c] of [[0,'#c3d1dc45'],[.3,'#b8c7d81b'],[.68,'#705b4719'],[.92,'#ffebc912'],[1,'#3f392f30']])
        sheen.addColorStop(u,c);
      ctx.fillStyle=sheen;ctx.fillRect(0,0,n,n);
    },1,1,128);
    foldedSheet.wrapT=THREE.ClampToEdgeWrapping;
    function steel(length) {
      const map=foldedSheet.clone();map.repeat.x=Math.round(length/.151);map.needsUpdate=true;
      return M('#fffefa',{map,metalness:.06,roughness:.47,side:THREE.DoubleSide});
    }
    function cornerTrim(parent, extent) {
      box(extent,.59,.071,ochre,0,.296,.038,parent);
      box(extent,.915,.076,darkBand,0,1.047,.039,parent);
    }
    cornerTrim(group(site,-5.74,0,11.45),5.52);
    cornerTrim(group(site,-8.5,0,9.2,-Math.PI/2),4.5);
    box(.082,.59,.082,ochre,-8.537,.296,11.487,site);
    box(.086,.915,.086,darkBand,-8.537,1.047,11.487,site);
    for(const x of [-7.16,-4.79]) {
      for (const dir of [-1,1]) {
        box(.062,.911,.087,cedarTrim,x+dir*.639,1.976,11.505,site);
        box(1.22,.052,.087,cedarTrim,x,1.976+dir*.462,11.505,site);
      }
      pane(south,17,4.5,['front',x,1.976,1.065,.719,W.white,2]);
    }
    for(const [lo,hi] of [[-2.79,.94],[1.29,2.62],[2.91,4.43],[4.8,8.17]]) {
      const width=hi-lo, cx=(lo+hi)/2;
      pane(south,17,4.5,['front',cx,1.27,width,2.045,zinc,width>2 ? 2:1]);
      box(width+.082,.315,.169,W.white,cx,2.533,11.538,site);
      for(let i=1;i<width/.167;i++) box(.009,.305,.016,ashlar,lo+i*.167,2.533,11.625,site,false);
      box(width+.036,.047,.204,zinc,cx,2.345,11.567,site);
      if(width<2) {
        const handleX=cx<2.7 ? hi-.16 : lo+.16;
        rod(site,[handleX,.991,11.679],[handleX,1.68,11.679],.022,zinc);
        for(const y of [1.01,1.66]) rod(site,[handleX,y,11.488],[handleX,y,11.68],.019,zinc);
      }
    }
    for(const x of [-2.975,1.115,2.765,4.615,8.331]) {
      box(.242,2.58,.268,W.door,x,1.352,11.568,site);
      for(let j=0;j<15;j++) box(.228,.16,.042,cedarTrim,x,.153+j*.171,11.718,site);
      box(.054,.136,.047,zinc,x,2.41,11.764,site,false);
    }
    for(let k=0;k<4;k++) box(11.54,.139,.167,timber,2.7,.104,11.826+k*.176,site);
    // 임영로의 창 상단을 따라 목재 기둥 사이로 처지는 작은 줄전구.
    const bulbShape = new THREE.SphereGeometry(.043,8,5);
    const posts=[-2.975,1.115,2.765,4.615,8.331];
    for(let k=1;k<posts.length;k++) {
      const a=posts[k-1], span=posts[k]-a, count=Math.round(span/.52);
      const wire=t=>[a+span*t,2.39-.048*span*4*t*(1-t),11.791];
      for(let i=0;i<count;i++) {
        const [x,y,z]=wire((i+.5)/count), bulb=new THREE.Mesh(bulbShape,C.lamp);
        rod(site,wire(i/count),wire((i+1)/count),.0065,timber);
        rod(site,[x,y,z],[x,y-.053,z],.018,zinc);
        bulb.position.set(x,y-.079,z);site.add(bulb);
        if(i%2===0) halo(site,x,y-.084,z,.34);
      }
    }
    // 임영로 날개는 편경사다. 높은 쪽은 도로변 외벽, 낮은 쪽은 중정 처마에 맞춘다.
    const halfWall=8.5, streetZ=11.45, courtZ=6.25, spanZ=streetZ-courtZ;
    const highY=4.74, lowY=3.12, seamY=2.948;
    box(17.014,.222,.198,W.white,0,2.787,11.53,site);
    box(17.02,.067,.207,flashing,0,2.915,11.54,site);
    box(17,highY-seamY,.019,steel(17),0,(highY+seamY)/2,streetZ+.004,site);
    box(17.048,.063,.087,flashing,0,highY-.011,streetZ-.011,site);
    const sideSkin=steel(spanZ);
    for(const s of [-1,1]) {
      box(.076,.2,4.5,W.white,s*8.531,2.798,9.2,site);
      box(.074,.054,spanZ,flashing,s*8.532,2.924,(courtZ+streetZ)/2,site);
      box(.054,highY-seamY,.054,zinc,s*(halfWall-.004),(highY+seamY)/2,streetZ-.004,site);
    }
    box(8.66, 0.41, 0.49, C.white, -4.15, 2.57, 6.73, site);
    box(8.6, 0.056, 0.44, ochre, -4.15, 2.35, 6.72, site);
    for (const x of [-6.27, -1.64]) {
      rod(site, [x, 0.35, 6.68], [x, 2.36, 6.68], 0.087, zinc, true);
      rod(site, [x, 0.07, 6.68], [x, 0.39, 6.68], 0.111, iron, true);
      rod(site, [x, 0.37, 6.68], [x, 0.44, 6.68], 0.14, iron);
    }

    // 홀의 용마루가 도로쪽 높은 끝선에 닿고, 양쪽 회첨은 임영로 날개의 기와와 같은 점열을 공유한다.
    // 눈은 기와색을 바꾸지 않고 곡면을 따라 별도 메시로 쌓는다.
    const courses = canvasTex((ctx, n) => {
      ctx.fillStyle = '#e2e2e2'; ctx.fillRect(0, 0, n, n);
      for (let i = 0; i < 4; i++) {
        const x = i * n / 4, w = n / 4, grad = ctx.createLinearGradient(x, 0, x + w, 0);
        ['#acacac', '#ffffff', '#bfbfbf', '#dddddd', '#eeeeee', '#acacac'].forEach((c, j) => grad.addColorStop([0, 0.12, 0.25, 0.58, 0.93, 1][j], c));
        ctx.fillStyle = grad; ctx.fillRect(x, 0, w, n);
      }
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = 'rgba(0,0,0,.48)'; ctx.fillRect(0, j * n / 4, n, 4);
        ctx.fillStyle = 'rgba(255,255,255,.57)'; ctx.fillRect(0, j * n / 4 + 4, n, 4);
      }
    }, 1, 1, 256);
    const overlap = canvasTex((ctx,n)=>{
      const ramp=ctx.createLinearGradient(0,0,0,n);
      [[0,'#ffffff'],[.72,'#e9e9e9'],[.92,'#c9c9c9'],[.94,'#838383'],[1,'#959595']].forEach(([x,col])=>ramp.addColorStop(x,col));
      ctx.fillStyle=ramp; ctx.fillRect(0,0,n,n);
    },1,12,64);
    const tiles = roofMat('#727980', { map: courses, bumpMap:courses, bumpScale:.028, roughness: 0.73, flatShading: false });
    const ridge = roofMat('#454b53'), eaves = M('#383338', { side: THREE.DoubleSide });
    const topA = [6.25, -2.23], topB = [6.25, streetZ];
    const lip = [[3.3,-5.18],[3.3,courtZ],[-halfWall,courtZ],[halfWall,courtZ],[9.2,-5.18]];
    const [north,inner,west,east,outer]=lip;
    // 제방길에서 보이는 합각은 홀 기와면의 끝이다. 아래 추녀만 대각선으로 올라가고
    // 합각 위에서는 양쪽 기와를 같은 수직면에 잘라 한 줄의 용마루로 잇는다.
    const steps=16, hipSteps=9, hipEnd=hipSteps/steps;
    const hipRun=topA[1]-north[1], gableZ=north[1]+hipRun*hipEnd;
    const slopeY=(t,street,curl)=>lowY+(highY-lowY)*t*(1-(.32-.19*street)*(1-t))+.15*curl*(1-t);
    const slopes = [
      [north,inner,topA,topB], [inner,west,topB,[-halfWall,streetZ]],
      [east,east,[halfWall,streetZ],topB], [east,outer,topB,topA], [outer,north,topA,topA]
    ];
    box(16.992,.16,spanZ-.01,timber,0,3.02,(courtZ+streetZ)/2,site);
    const mix = (a, b, t) => a + (b - a) * t;
    function mesh(verts, uv, indices, mat) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(indices); geo.computeVertexNormals(); site.add(shade(new THREE.Mesh(geo, mat)));
    }
    // 한 면이 삼각형으로 끝나는 곳까지 눈과 기와의 경계를 공유한다.
    const rolls = [], rollUV = [], rollFaces = [];
    const snowPos = [], snowUV = [], snowFaces = [], snowVertices = new Map();
    const snap = v => Math.round(v * 1e5 + 1e-6);
    function snowSlope(surface,k) {
      // 처마 단면을 기와 안쪽에서 시작해 둥글게 말고, 끝선은 조금씩 드나들게 한다.
      const rows = [[0.042, -0.045], [0.021, 0.23], [0.022, 0.57], [0.037, 0.86], [0.066, 1]];
      for (let j = 2; j <= (k===4 ? hipSteps:steps); j++) rows.push([j / steps, 1]);
      const n = k===4 ? 2*(steps-hipSteps) : k===2 ? 16 : 48;
      const cut=k===1 || k===2, side=[], back=[];
      let prev;
      for (const [t, profile] of rows) {
        const row = [];
        for (let i = 0; i <= n; i++) {
          const u = i / n, [ex, , ez] = surface(u, 0);
          const edge = (0.014 * Math.sin(ex * 2.2 + ez * 3.8) + 0.005 * Math.cos(ex * 4.7 - ez * 5.1)) * Math.max(0, 1 - t * 10);
          const f = t + edge, [x, y, z] = surface(u, f);
          const wave = 0.023 * Math.sin(1.69 * x - 1.22 * z) + 0.017 * Math.cos(3.9 * z + 2.18 * x);
          // 용마루와 추녀를 두르는 두께. 회첨 쪽은 마루가 없어 완만하게 둔다.
          const hip = Math.abs(Math.abs(x-topA[0])-(topA[1]-z));
          const main = Math.max(Math.abs(x-topA[0]),gableZ-z);
          const crest = Math.max(.165*Math.exp(-5.6*main*main), z<=gableZ+.00001 ? .094*Math.exp(-4.5*hip*hip) : 0);
          const depth = profile < 0 ? profile : (0.165 + wave + crest) * profile;
          const key = snap(x) + ',' + snap(y + depth) + ',' + snap(z);
          if (!snowVertices.has(key)) {
            snowVertices.set(key, snowPos.length / 3);
            snowPos.push(x, y + depth, z); snowUV.push(x, z);
          }
          row.push(snowVertices.get(key));
          if(cut) {
            if((k===1 && i===n)||(k===2 && !i))side.push([row[i],y]);
            if(t===1)back.push([row[i],y]);
          }
          if(t>=hipEnd && ((k===0 && i===0)||(k===3 && i===n)))side.push([row[i],y]);
          if(k===4 && t===hipEnd)back.push([row[i],y]);
          if (i && prev) {
            snowFaces.push(prev[i - 1], prev[i], row[i - 1]);
            if (row[i - 1] !== row[i]) snowFaces.push(prev[i], row[i], row[i - 1]);
          }
        }
        prev = row;
      }
      // 철판과 합각 위의 눈은 기와 끝까지 단면을 닫는다.
      for(const edge of [side,back]) {
        let last;
        for(const [j,h] of edge) {
          const x=snowPos[3*j],y=snowPos[3*j+1],z=snowPos[3*j+2],b=snowPos.length/3;
          snowPos.push(x,y,z,x,h-.004,z); snowUV.push(x,z,x,z);
          if(last!=null)snowFaces.push(last,b,b+1,last,b+1,last+1);
          last=b;
        }
      }
    }
    for (const [k,[a,b,c,d]] of slopes.entries()) {
      const axis = k===0 || k===3 ? 1 : 0, len = Math.abs(b[axis]-a[axis]);
      const width = len || Math.abs(d[axis]-c[axis]);
      const count = Math.round(width/.26), cols = k===4 ? 2*(steps-hipSteps) : 16;
      const endRow=k===4 ? hipSteps:steps;
      const dir = Math.sign((b[axis]-a[axis]) || (d[axis]-c[axis])), pitch = width/count;
      const single = k===1 || k===2, rows = single ? 5:3;
      const surface = (u, t) => {
        const curl = (k===0 || k===4 ? (1-u)**6:0)+(k>=3 ? u**6:0);
        const street = single ? 1 : k===0 ? u**2 : k===3 ? (1-u)**2 : 0;
        const startX = k===3 ? outer[0]-(outer[0]-halfWall)*(1-u)**3 : mix(a[0],b[0],u);
        const beginZ=k===0 && t>hipEnd ? gableZ : mix(a[1],c[1],t);
        const endZ=k===3 && t>hipEnd ? gableZ : mix(b[1],d[1],t);
        return [mix(startX,mix(c[0],d[0],u),t),slopeY(t,street,curl),mix(beginZ,endZ,u)];
      };
      if(single) {
        // 측면 철판 윗선을 기와 경사점에서 직접 얻어 직사각형 가림벽이나 빈틈이 남지 않는다.
        const out = k===1 ? -1:1, points=[],map=[],faces=[];
        for(let j=0;j<=steps;j++) {
          const [x,y,z]=surface(out<0?1:0,j/steps), p=2*j;
          points.push(x+out*.005,seamY,z,x,y,z);
          map.push(j/steps,0,j/steps,(y-seamY)/(highY-seamY));
          if(j)faces.push(p-2,p-1,p,p-1,p+1,p);
        }
        mesh(points,map,faces,sideSkin);
      }
      if(k===3) {
        // 홀 바깥 처마가 임영로 벽선으로 좁아지는 만큼 하부 목재 판도 함께 재단한다.
        const underside=new THREE.Shape();
        underside.moveTo(north[0]+.006,-north[1]-.006);
        underside.lineTo(north[0]+.006,-courtZ);
        for(let i=0;i<=cols;i++) {
          const [x,,z]=surface(i/cols,0);underside.lineTo(x-.005,-z);
        }
        underside.closePath();
        const deck=new THREE.ExtrudeGeometry(underside,{depth:.16,bevelEnabled:false});
        deck.rotateX(-Math.PI/2);deck.translate(0,2.94,0);
        site.add(shade(new THREE.Mesh(deck,timber)));
      }
      if(k===4) {
        // 합각 하변은 짧은 지붕의 마지막 줄, 양쪽 빗변은 긴 지붕의 바깥 경계와 일치한다.
        const wall=[], tex=[], faces=[];
        for(let i=0;i<=cols;i++) {
          const u=i/cols, [x,y,z]=surface(u,hipEnd), p=2*i;
          const t=hipEnd+Math.min(i,cols-i)/steps, cap=slopeY(t,0,1);
          wall.push(x,y,z,x,cap,z);tex.push(u,0,u,(cap-y)/(highY-lowY));
          if(i>1)faces.push(p-2,p,p-1);
          if(i && i<cols)faces.push(p,p+1,p-1);
          if(i) {
            const [px,py]=wall.slice(3*(p-1),3*(p-1)+2);
            rod(site,[px,py-.03,z],[x,cap-.03,z],.057,ridge,true);
            if(i>1 && i<cols)rod(site,[px,py-.106,z],[x,cap-.106,z],.035,chalk);
          }
        }
        mesh(wall,tex,faces,timber);
      }
      const pos = [], uv = [], idx = [];
      for (let j = 0; j <= endRow; j++) for (let i = 0; i <= cols; i++) {
        const p = surface(i / cols, j / steps);
        pos.push(...p); uv.push((p[axis]-a[axis])*dir/(4*pitch),j/steps*rows);
        if (i < cols && j < endRow) {
          const q = j * (cols + 1) + i;
          if (j || len)idx.push(q, q + 1, q + cols + 1);
          idx.push(q + 1, q + cols + 2, q + cols + 1);
        }
      }
      mesh(pos, uv, idx, tiles);
      // 수키와를 처마와 직각인 선을 따라 올리고, 추녀와 회첨 선에서 각각 끊는다.
      const left = (c[axis]-a[axis])*dir, right = (d[axis]-b[axis])*dir;
      for(let i=Math.floor(Math.min(0,left)/pitch);i<Math.ceil((len+Math.max(0,right))/pitch);i++) {
        const u0=(i+.5)*pitch;
        let lo=0, hi=endRow/steps;
        if(left>0 && (k!==0 || u0<left*hipEnd)) hi=Math.min(hi,u0/left);
        else if(left<0) lo=Math.max(lo,u0/left);
        if(right<0 && (k!==3 || u0>len+right*hipEnd)) hi=Math.min(hi,(u0-len)/right);
        else if(right>0) lo=Math.max(lo,(u0-len)/right);
        if(hi-lo<.032) continue;
        const parts=Math.max(1,Math.ceil((hi-lo)*steps));
        for(let j=0;j<=parts;j++){
          const t=mix(lo,hi,j/parts), begin=left*(k===0 ? Math.min(t,hipEnd) : t);
          const finish=len+right*(k===3 ? Math.min(t,hipEnd) : t);
          const span=Math.max(.001,finish-begin),q=rolls.length/3;
          for(const s of [-1,-.44,.44,1]){
            const u=THREE.MathUtils.clamp((u0+s*.052-begin)/span,0,1);
            const v=surface(u,t);
            v[1]+=Math.abs(s)>.5 ? -.007 : .042*Math.min(1,span*Math.min(u,1-u)/.065,(endRow/steps-t)*35);
            rolls.push(...v); rollUV.push(.5+s*.5,t*rows/3);
          }
          if(j) for(let m=q;m<q+3;m++) rollFaces.push(m-4,m-3,m,m-3,m+1,m);
        }
      }
      snowSlope(surface,k);
      if(!len)continue;
      const rim = [], face = [], coords = [];
      for (let i = 0; i <= cols; i++) {
        const [x, y, z] = surface(i / cols, 0);
        rim.push(x, y, z, x, 2.948, z); coords.push(i / cols, 1, i / cols, 0);
        const q = i * 2;
        if (i < cols) face.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
      }
      mesh(rim, coords, face, eaves);
      const dx=axis===1?dir:0, dz=axis===0?-dir:0;
      for (let i = 0; i < count; i++) {
        const [x, y, z] = surface((i + 0.5) / count, 0);
        rod(site, [x - dx * 0.075, y - 0.07, z - dz * 0.075], [x + dx * 0.18, y + 0.053, z + dz * 0.18], 0.074, ridge);
        if (i%2===1) {
          rod(site, [x+dx*.016,2.914,z+dz*.016], [x+dx*.64,3.007,z+dz*.64], .064, timber);
          rod(site, [x-dx*.008,2.911,z-dz*.008], [x+dx*.028,2.915,z+dz*.028], .063, chalk);
        }
      }
      if (k===0 || k===4) for (let j = 0; j < hipSteps; j++) rod(site, surface(0, j / steps), surface(0, (j + 1) / steps), 0.108, ridge, true);
      if (k===0) rod(site, [c[0],highY+.03,gableZ+.014], [d[0],highY+.03,d[1]-.022], .145,ridge,true);
    }
    mesh(rolls,rollUV,rollFaces,roofMat('#7b8289',{map:overlap,bumpMap:overlap,bumpScale:.017,roughness:.69,flatShading:false}));
    mesh(snowPos, snowUV, snowFaces, C.snow);

    // 마당 쪽으로 넓힌 홀. 양 끝 격자 미닫이문 사이 여섯 칸의 통창과 투명 채광 지붕.
    const frame = group(site, 2.6, 0, 0.85);
    const spans = [-6.04, -4.6, -3.5, -2.33, -1.17, 0, 1.17, 2.33, 3.5, 4.6, 6.04];
    // 회랑 양 끝과 홀 안쪽의 노출 보, 천장 레일과 펜던트 등.
    for(const z of [-4.68,6.18]) box(.23,2.82,.22,timber,6.22,1.55,z,site);
    for(const x of [4.08,6.22]) box(.215,.23,12.08,timber,x,2.79,.85,site);
    for(const z of [-3.11,-.35,2.44,5.16]) {
      rod(site,[5.26,2.923,z],[5.26,2.34,z],.012,C.dark);
      const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.078,.197,.136,12),chalk);
      lamp.position.set(5.26,2.28,z); site.add(shade(lamp));
      rod(site,[5.26,2.196,z],[5.26,2.216,z],.183,C.lamp);
    }
    for(let i=0;i<8;i++) box(4.32,.132,.088,timber,6.23,2.883,-4.43+i*1.51,site);
    box(3.97,.119,12.06,ashlar,6.29,.195,.85,site);
    for(const z of [-2.48,3.97]){
      box(.21,2.3,1.49,W.white,8.22,1.4,z,site);
      box(.095,2.14,1.28,ashlar,8.081,1.32,z,site);
      box(.12,.046,.21,zinc,8.015,1.24,z-.49,site,false);
    }
    for (const z of spans) box(0.104, 2.43, 0.096, pine, 0, 1.35, z, frame);
    for (const y of [0.19, 2.55]) box(0.12, 0.13, 12.18, lintel, 0, y, 0, frame);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(12.1, 2.26), corridorGlass);
    glass.position.set(0.018, 1.37, 0); glass.rotation.y = -Math.PI / 2; frame.add(glass);
    box(0.11, 0.08, 7, lintel, 0, 0.64, 0, frame);
    box(0.06, 0.35, 7, C.poly, 0, 0.43, 0, frame, false);
    for(const y of [.266,.584]) box(.065,.037,6.91,zinc,-.051,y,0,frame,false);
    for (const z of spans.slice(2,-2)) box(.064,.328,.031,zinc,-.049,.426,z,frame,false);
    for (const s of [-1, 1]) {
      box(0.095, 0.09, 1.45, pine, 0, 0.64, s * 5.32, frame);
      for (let j = 1; j <= 12; j++) box(0.071, 0.022, 1.06, pine, 0, 0.225 + j * 0.176, s * 4.05, frame, false);
      for (const z of [3.86, 4.24]) box(0.077, 2.27, 0.027, pine, 0, 1.37, s * z, frame, false);
      box(0.04, 0.38, 0.05, W.dark, -0.06, 1.15, s * 3.62, frame, false);
    }
    const canopy = group(frame, 0.65, 2.68, 0);
    canopy.rotation.z = 0.1;
    box(1.86, 0.035, 12.1, C.poly, 0, 0.077, 0, canopy, false);
    snowLayer(canopy,.94,12.09,-.46,.095,0,.097);
    for (let j = 0; j <= 18; j++) box(1.84, 0.097, 0.073, pine, 0, 0, -6 + j * 2 / 3, canopy);
    for (const x of [-0.88, -0.3, 0.3, 0.88]) box(0.06, 0.086, 12.12, pine, x, 0.006, 0, canopy);
    for (const z of [-3.25, 0, 3.25]) {
      rod(site, [3, 2.58, z + 0.85], [3, 2.35, z + 0.85], 0.032, C.dark);
      box(0.13, 0.1, 0.13, C.lamp, 3, 2.31, z + 0.85, site, false);
      halo(site,3,2.28,z+.85,.79);
    }
    // 창을 향해 나란히 놓인 접이식 원목 의자.
    for (const z of [0.43, 1.29]) {
      const chair = group(site, 3.46, 0.14, z);
      contact(chair,0,0,1.42,1.05);
      for (const side of [-0.266, 0.266]) {
        rod(chair, [-0.3, 0, side], [0.4, 1.07, side], 0.038, C.timber, true);
        rod(chair, [0.34, 0, side], [-0.27, 0.54, side], 0.038, C.timber, true);
        box(0.61, 0.055, 0.072, C.timber, -0.066, 0.63, side, chair);
      }
      for (let j = 0; j < 6; j++) {
        box(0.073, 0.04, 0.51, C.timber, -0.26 + 0.086 * j, 0.46, 0, chair);
        box(0.045, 0.068, 0.55, C.timber, 0.088 + 0.057 * j, 0.58 + 0.087 * j, 0, chair).rotation.z = -0.58;
      }
    }

    // 대문 양쪽 세로 판재 담과 석등. 마당은 파라솔을 치운 대표 사진의 구성을 따른다.
    const boards=joinery('#735e4f');
    const fenceTip=gableGeo(.09,.187,.066);
    for (const [a, b] of [[-6.36, 0.96], [3.22, 6.95]]) {
      const n = Math.round((b - a) / 0.22);
      for (let i = 0; i < n; i++) {
        const z=a+(i+.5)*(b-a)/n;
        box(.09,1.88,(b-a)/n-.03,boards,-8.4,.97,z,site);
        const tip=new THREE.Mesh(fenceTip,boards);
        tip.position.set(-8.4,1.909,z);site.add(shade(tip));
      }
      for (const y of [0.19, 1.53]) box(0.085, 0.1, b - a, timber, -8.32, y, (a + b) / 2, site);
      snowLayer(site,.11,b-a,-8.4,1.91,(a+b)/2,.081);
    }
    const gate = group(site, -8.36, 0, 2.09);
    for (const z of [-1.13, 1.13]) {
      box(0.21, 2.4, 0.21, timber, 0, 1.2, z, gate);
      box(1.9, 0.16, 0.16, timber, 0, 2.25, z, gate);
    }
    box(0.18, 0.2, 2.91, timber, 0, 2.6, 0, gate);
    const gateRoof = roofMat('#64534b'), trimWood=joinery('#876752',false);
    snowLayer(gate,2.24,3.04,0,2.79,0,.137,x=>-Math.abs(x)*.42);
    for (const s of [-1, 1]) {
      box(1.22, 0.116, 3.04, gateRoof, s * 0.55, 2.5, 0, gate).rotation.z = -s * 0.398;
      for(const z of [-1.493,1.493]) box(1.238,.144,.068,trimWood,s*.55,2.462,z,gate).rotation.z=-s*.398;
      const door=group(gate,-.56,0,s*1.04,s*1.48);
      for(let j=-3;j<=3;j++)box(.085,2.08,.143,boards,0,1.157,j*.147,door);
      for(const y of [.354,1.846]) {
        box(.046,.087,1.016,timber,s*.059,y,0,door);
        box(.022,.064,.284,C.dark,s*.089,y,s*.36,door);
      }
      box(.047,.231,.043,iron,s*.064,1.16,-s*.391,door,false);
    }
    const threshold=M('#fffdf6',{roughness:.8});
    box(3.34,.054,2.15,chalk,-.34,.054,0,gate,false);
    for(let i=0;i<5;i++) for(let k=0;k<3;k++)
      box(.658,.024,.706,threshold,.994-i*.667,.084,(k-1)*.716,gate,false);
    for(const s of [-1,1]) {
      contact(gate,-.22,s*1.03,2.73,.65,.097);
      for(let j=-2;j<=2;j++) box(1.13,.076,.077,timber,s*.45,2.416,j*.636,gate).rotation.z=-s*.398;
    }
    for (const z of [-5.3,-3.2,-1.1,.57,4.5,6.54,8.6,10.7])
      contact(site,-8.56,z,1.63,4.72,.039);
    for(let i=0;i<10;i++)contact(site,-7.71+1.724*i,11.71,3.92,1.67,.036);
    for (let i=0; i<8; i++) {
      contact(site,2.42,-4.65+i*1.49,1.32,3.24,.055);
      contact(site,-7.75+i*1.37,6.71,3.2,1.56,.055);
    }
    const lamp = group(site, -7.7, 0.06, 4.25);
    box(0.9, 0.14, 0.9, C.stone, 0, 0.07, 0, lamp);
    for (const s of [-1, 1]) {
      rod(lamp, [s * 0.17, 0.14, 0], [-s * 0.17, 0.75, 0], 0.12, C.stone, true);
      for (const t of [-1, 1]) box(0.108, 0.4, 0.108, C.stone, s * 0.22, 1.04, t * 0.22, lamp);
    }
    box(0.77, 0.14, 0.77, C.stone, 0, 0.79, 0, lamp);
    box(0.29, 0.32, 0.29, C.lamp, 0, 1.03, 0, lamp, false);
    box(0.84, 0.1, 0.84, C.stone, 0, 1.25, 0, lamp);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.25, 4), C.stone);
    cap.position.y = 1.42; cap.rotation.y = Math.PI / 4; lamp.add(shade(cap));
    snowLayer(lamp,.92,.92,0,1.54,0,.101,(x,z)=>-.52*Math.max(Math.abs(x),Math.abs(z)));
    rod(lamp, [0, 1.48, 0], [0, 1.65, 0], 0.102, C.stone, true);
    for (const x of [-6.15, -3.25]) for (let i = 0; i < 3; i++) box(1.53, 0.11, 0.51, ashlar, x, 0.12 + i * 0.116, 5.97, site);
    for (const [x, z] of [[-6.93, 4.8], [-3.24, -3.81], [-0.55, -3.81], [-4.75, 6.35], [1.42, 6.25]]) {
      rod(site, [x, 0.06, z], [x, 0.198, z], 0.084, C.dark);
      rod(site, [x, 0.19, z], [x, 0.24, z], 0.087, C.lamp);
      halo(site,x,.28,z,1.1);
    }
    pointLight(site,4.36,2.18,.91,17,'#fff0d6');
    pointLight(site,-3.23,.81,-3.88,7);
    pointLight(site,-.48,.68,-3.87,5);
    pointLight(site,1.13,.76,6.15,6,'#ffe9c4');
    pointLight(site,-4.72,.52,6.09,6,'#ffe3b3');
    pointLight(site,-6.89,.9,4.47,5);
    pointLight(site,2.25,2.11,-2.65,7,'#fff8e0');

    // 주변은 기존 항공사진 좌표계. 도로 위로 돌출하던 매스와 서로 겹치던 이웃집을 경계 안쪽으로 조정.
    const env = group(site, -0.6, 0, 1.1, -2.13);
    const along = Math.atan2(-.81,.58), bank = .245;
    // 두 차도와 교량은 같은 상판 높이. 골목과 마당은 원래 지면에 남긴다.
    const level = 2.50, walk = .11, avenue = group(env, 22.8, level, 0, along), quay = group(env, 0, level, 18.4, bank);
    const curb = clip(M('#b7b4ad')), paint = clip(M('#dfdcd1')), line = clip(ochre);
    const rail = clip(M('#bcc0c2',{metalness:.16,roughness:.4,flatShading:false}));
    const patina = canvasTex((ctx,n)=>{
      const wash=ctx.createLinearGradient(0,0,0,n);
      wash.addColorStop(0,'#dfdfdc'); wash.addColorStop(.13,'#f6f6f3');
      wash.addColorStop(.87,'#ececea'); wash.addColorStop(1,'#ccc9c2');
      ctx.fillStyle=wash; ctx.fillRect(0,0,n,n);
      for(let i=1;i<=850;i++) {
        const x=(.61391*i%1)*n, y=(.324352*i%1)*n;
        ctx.fillStyle=i%3 ? '#493f3210' : '#ffffff4d';
        ctx.fillRect(x,y,.4+Math.abs(Math.sin(i)),1+i%5);
        if(i%16===0) ctx.fillRect(x,0,1.4,n*(.12+Math.sin(i*14)*.105));
      }
    },1,1,256);
    const concrete=clip(M('#b5b3ae',{map:patina,roughness:.94}));
    // 포장과 수면은 각각 골재와 짧은 물결의 실제 크기에 맞춰 따로 반복한다.
    let localSeed=72651;
    const noise = ()=>(localSeed=localSeed*16807%2147483647)/2147483647;
    const aggregate=canvasTex((ctx,n)=>{
      ctx.fillStyle='#dedede'; ctx.fillRect(0,0,n,n);
      for(let i=0;i<145;i++) {
        const x=noise()*n, y=noise()*n, r=6+noise()*41;
        const cloud=ctx.createRadialGradient(x,y,0,x,y,r);
        cloud.addColorStop(0,i%3 ? '#514d491d':'#ffffff62');cloud.addColorStop(1,'#ffffff00');
        ctx.fillStyle=cloud;ctx.fillRect(x-r,y-r,2*r,2*r);
      }
      for(let i=0;i<36000;i++){
        ctx.fillStyle=i%3 ? '#fffefb90':'#302d2a48';
        ctx.fillRect(noise()*n,noise()*n,.6+noise()*1.42,.7+noise()*1.38);
      }
    },.28,.28,384);
    cRoad.color.set('#797c80');
    Object.assign(cRoad,{map:aggregate,bumpMap:aggregate,bumpScale:.011,roughness:.91});
    const ripples=canvasTex((ctx,n)=>{
      ctx.fillStyle='#bfcfd5';ctx.fillRect(0,0,n,n);
      for(let i=0;i<1360;i++){
        const x=noise()*n, y=noise()*n, w=3+noise()*39, h=.38+noise()*2.1;
        ctx.fillStyle=i%3===0?'#204c5336':i%4===0?'#fcfeffbc':'#edf6fa77';
        for(const u of x+w>n?[x,x-n]:x<w?[x,x+n]:[x]){
          ctx.beginPath();ctx.ellipse(u,y,w,h,.19*Math.cos(y*.043)+noise()*.06,0,Math.PI*2);ctx.fill();
        }
      }
    },13.8,6.6,512);
    cWater.color.set('#748e91');
    Object.assign(cWater,{map:ripples,bumpMap:ripples,bumpScale:.048,roughness:.51});
    strip(env,140,33,0,38,bank,cWater,.02);
    // 흰색 점선과 황색 중앙선을 제외한 차도는 같은 좌표 단위의 아스팔트로 잇는다.
    function paving(parent,outline,mat,h,top) {
      const geo = new THREE.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false});
      geo.rotateX(-Math.PI/2);
      const slab = new THREE.Mesh(geo,mat); slab.position.y=top-h; slab.receiveShadow=true;
      parent.add(slab);
      return slab;
    }
    const avenueShape = new THREE.Shape();
    avenueShape.moveTo(-65,-5);avenueShape.lineTo(46.4,-5);
    avenueShape.lineTo(46.4,5);avenueShape.lineTo(-65,5);avenueShape.closePath();
    paving(avenue,avenueShape,cRoad,.064,0);
    // 도로 옆 골목 사진의 다리 하부 개방부와 콘크리트 교각.
    box(111.4,.283,10,curb,-9.3,-.2055,0,avenue);
    box(85,level-.347,5.68,curb,-22.5,-(level+.347)/2,-2.142,avenue,false);
    box(85,.18,.26,concrete,-22.5,-.436,4.84,avenue,false);
    for(let x=-40;x<=17;x+=5.68) {
      box(.45,level-.347,.49,concrete,x,-(level+.347)/2,3.72,avenue,false);
      box(.65,.21,4.25,concrete,x,-.45,2.82,avenue,false);
    }
    const lane=clip(M('#bfb9b1',{map:aggregate,roughness:.97}));
    const baseMap=aggregate.clone();baseMap.repeat.set(PW*.28,PD*.28);baseMap.needsUpdate=true;
    const pavement=g.children.find(m=>Array.isArray(m.material));
    if(pavement)pavement.material[2].map=baseMap;
    const laneSlab = new THREE.Shape();
    laneSlab.moveTo(-12.68,10.9);laneSlab.lineTo(-8.58,10.9);laneSlab.lineTo(-8.58,-11.53);
    laneSlab.lineTo(8.65,-11.53);laneSlab.lineTo(8.65,-15.1);laneSlab.lineTo(-12.68,-15.1);laneSlab.closePath();
    paving(site,laneSlab,lane,.034,.034);
    // 도로 아래 배수로와 철제 그레이팅.
    const grate=canvasTex((ctx,n)=>{
      ctx.fillStyle='#574f47';ctx.fillRect(0,0,n,n);
      for(let i=0;i<12;i++) {
        ctx.fillStyle='#918e89';ctx.fillRect(i*n/12,0,4,n);
      }
      for(let i=0;i<4;i++)ctx.fillRect(0,i*n/4,n,3);
    },25,1,128);
    strip(avenue,22,.264,-5.88,4.09,0,clip(M('#908c86',{map:grate})),.049-level);
    for(let i=0;i<8;i++)contact(avenue,-16.04+2.91*i,4.18,5.84,3.99,.041-level);
    // 제방길 좌표에서 임영로의 양쪽 경계를 구해 상판과 보도를 맞댄다.
    const ox = 22.8*Math.cos(bank)+18.4*Math.sin(bank), oz = 22.8*Math.sin(bank)-18.4*Math.cos(bank);
    const ca = Math.cos(bank-along), sa = Math.sin(bank-along);
    const onAve = (z,v) => (z-oz-v*ca)/sa;
    const onQuay = (z,v) => ox+onAve(z,v)*ca-v*sa;
    // 위성 사진의 상단 (525,755)에서 하단 (596,537) 방향. 마당으로 내려가는 축은 북동 약 18도.
    const stairX=17.08, stairZ=-4.12, stairW=2.57;
    const turnAngle=-Math.atan2(71,218)-bank, sc=Math.cos(turnAngle), ss=Math.sin(turnAngle);
    const stairs=group(quay,stairX,-level,stairZ,turnAngle);
    const edgeL=-stairW/2-1.04, edgeR=stairW/2+.927;
    const lipPoint=x=>new THREE.Vector2(stairX+sc*x,stairZ-ss*x);
    const notch=[new THREE.Vector2(stairX+edgeL/sc-.48,stairZ),lipPoint(edgeL),
      lipPoint(-stairW/2),lipPoint(stairW/2),lipPoint(edgeR),new THREE.Vector2(stairX+edgeR/sc+.34,stairZ)];
    // 양쪽 보도에서 횡단보도 폭만큼 턱을 낮춘다.
    const crossX=stairX-.05, crossHalf=1.1, stop=2.61;
    function curbRamp(shape,side) {
      const w=crossHalf+.23, left=crossX-side*w, right=crossX+side*w;
      shape.lineTo(left,-side*2.5); shape.lineTo(left,-side*3.02);
      shape.lineTo(right,-side*3.02); shape.lineTo(right,-side*2.5);
      const geo=new THREE.BoxGeometry(2*w,walk,.52,3,1,1), p=geo.attributes.position;
      for(let i=0;i<p.count;i++) if(Math.abs(p.getX(i))<w-.01) {
        p.setX(i,Math.sign(p.getX(i))*crossHalf);
        if(p.getZ(i)*side<0 && p.getY(i)>0)p.setY(i,.012-walk/2);
      }
      geo.computeVertexNormals();
      const ramp=new THREE.Mesh(geo,curb);
      ramp.position.set(crossX,walk/2,side*2.76); ramp.receiveShadow=true; quay.add(ramp);
    }
    // 제방길의 방호벽은 화단 앞을 감싸지 않고 차도 가장자리를 따라 임영로로 돌아간다.
    const railZ=-2.78, wallStart=notch[3].x+.24, turnEnd=onAve(railZ,4.87)-3.38;
    function bend(z,v) {
      const x=onQuay(z,v), r=onAve(z,v)-turnEnd;
      return new THREE.QuadraticBezierCurve(new THREE.Vector2(x-r,z),new THREE.Vector2(x,z),
        new THREE.Vector2(x-ca*r,z-sa*r)).getPoints(16);
    }
    const turn=bend(railZ,4.87);
    const apron=new THREE.Shape();
    apron.moveTo(-70,-stairZ);
    for(const p of [...notch,...bend(stairZ,5),...bend(-2.5,4.28).reverse()]) apron.lineTo(p.x,-p.y);
    curbRamp(apron,-1);
    apron.lineTo(-70,2.5); apron.closePath();
    paving(quay,apron,curb,walk,walk).castShadow=true;
    function bankSection(side, z1, z2, mat, h, top) {
      const X = z => onQuay(z, -5*side);
      const outline = new THREE.Shape();
      outline.moveTo(side*70,-z1);
      // 상판과 보도, 옹벽을 계단 머리의 실제 사선으로 잘라 첫 단이 보도 밑으로 묻히지 않는다.
      if(side<0 && z1===stairZ) for(const p of notch) outline.lineTo(p.x,-p.y);
      if(side<0 && z1===2.5)curbRamp(outline,1);
      outline.lineTo(X(z1),-z1); outline.lineTo(X(z2),-z2);
      outline.lineTo(side*70,-z2); outline.closePath();
      return paving(quay,outline,mat,h,top);
    }
    const quayLight=19.88, avenueLight=.62, wallTop=walk+.4585;
    const copper=M('#a4553a',{metalness:.21,roughness:.54}), trim=M('#bd754b',{metalness:.18,roughness:.55});
    function railing(parent, a, b, z, lampX) {
      if (b<=a) return;
      if(lampX!==undefined) {
        // 두 수평 난간은 등주 양쪽 지주에서 끝나며 콘크리트 받침은 화단 쪽으로 넓어진다.
        railing(parent,a,lampX-.255,z);
        railing(parent,lampX+.255,b,z);
        const side=parent===quay?1:-1, baseZ=z-side*.089;
        box(.51,.463,.415,concrete,lampX,wallTop-.2315,baseZ,parent);
        streetLight(parent,lampX,baseZ,side,wallTop);
        return;
      }
      const count = Math.ceil((b-a)/1.95), spacing=(b-a)/count;
      for(let i=0;i<count;i++) box(spacing-.013,.463,.237,concrete,a+(i+.5)*spacing,walk+.227,z,parent,true);
      for (const y of [.688,.984]) rod(parent,[a,walk+y,z],[b,walk+y,z],.047,rail);
      for(let j=0;j<=count;j++) box(.083,.554,.114,rail,a+spacing*j,walk+.719,z,parent,false);
    }
    for (const side of [-1,1]) {
      bankSection(side,stairZ,3.37,concrete,level-.064,-.064).castShadow=true;
      bankSection(side,stairZ,3.37,cRoad,.064,0);
      if(side>0)bankSection(side,stairZ,-2.5,curb,walk,walk);
      bankSection(side,2.5,3.37,curb,walk,walk);
      if(side>0)bankSection(side,-.042,.042,line,.008,.01);
      for(const z of [-4.04,3.29]) {
        const v = -side*4.87, end = onQuay(z,-side*5);
        const corner = side<0 && z<0;
        if(corner) {
          railing(quay,-34,notch[0].x,z);
          railing(quay,wallStart,turn[0].x,railZ,quayLight);
        }
        else railing(quay, Math.min(57*side,end), Math.max(57*side,end), z);
        const a = z<0 ? -42 : onAve(2.5,v), b = corner ? turnEnd : z<0 ? onAve(-2.5,v) : 20;
        box(b-a,walk,.72,curb,(a+b)/2,walk/2,-side*4.64,avenue,false);
        railing(avenue,z<0?a:onAve(z,v),corner?turnEnd:z<0?onAve(z,v):b,v,corner?avenueLight:undefined);
      }
    }
    const wall=new THREE.Shape();
    for(const [i,p] of [...bend(railZ-.118,4.988),...bend(railZ+.118,4.752).reverse()].entries()) {
      if(i===0)wall.moveTo(p.x,-p.y); else wall.lineTo(p.x,-p.y);
    }
    wall.closePath();
    paving(quay,wall,concrete,.46,walk+.4585).castShadow=true;
    for(let i=1;i<turn.length;i++) {
      const a=turn[i-1],b=turn[i];
      for(const y of [.688,.984]) {
        const r=b.clone().sub(a).normalize().multiplyScalar(.007);
        rod(quay,[a.x-r.x,walk+y,a.y-r.y],[b.x+r.x,walk+y,b.y+r.y],.047,rail);
      }
      if(i%4===0 && i<16)box(.091,.556,.118,rail,b.x,walk+.719,b.y,quay,false);
    }
    // 사진의 교차로 쪽 계단 단수로 추정한 높이차. 마지막 디딤은 골목 포장에 닿는다.
    const risers=15, run=.435, stairRun=run*(risers-1), topY=level+walk, drop=topY-.034;
    for(let i=0;i<risers-1;i++) {
      const h=topY-drop*(i+1)/risers;
      box(stairW,h,run,curb,0,h/2,-(i+.5)*run,stairs);
      box(stairW,.021,.038,rail,0,h,-(i+.95)*run,stairs,false);
    }
    for(const x of [-stairW/2+.115,stairW/2-.115]) {
      const y0=topY-drop/(2*risers), dy=drop*(risers-1)/risers;
      for (const y of [y0+.56,y0+.97]) {
        rod(stairs,[x,y,0],[x,y-dy,-stairRun],.038,rail,true);
        rod(stairs,[x,y,0],[x,y,.277],.038,rail);
        rod(stairs,[x,y-dy,-stairRun],[x,y-dy,-stairRun-.255],.038,rail);
      }
      for(const t of [0,.2,.4,.6,.8,1]) {
        const z=-stairRun*t, y=y0-dy*t;
        rod(stairs,[x,y-.12,z],[x,.97+y,z],.034,rail,true);
      }
      for(const [y,z] of [[y0,.277],[y0-dy,-stairRun-.255]]) {
        rod(stairs,[x,y-.12,z],[x,y+.97,z],.034,rail,true);
        const cap=new THREE.Mesh(new THREE.SphereGeometry(.038,10,6),rail);
        cap.position.set(x,y+.97,z); stairs.add(cap);
      }
    }
    // 골목 끝 모서리와 측벽을 계단 좌표로 변환해 참의 경사 끝선을 한 번만 그린다.
    const atStair=(x,z)=>stairs.worldToLocal(site.localToWorld(V(x,0,z)));
    const end=atStair(-12.68,15.1), start=atStair(-12.68,0);
    const xAtRun=end.x+(start.x-end.x)*(-stairRun-end.z)/(start.z-end.z);
    const landing=new THREE.Shape();
    landing.moveTo(xAtRun,stairRun);landing.lineTo(edgeR+.019,stairRun);
    landing.lineTo(edgeR+.019,stairRun+.71);landing.lineTo(end.x,-end.z);landing.closePath();
    paving(stairs,landing,lane,.034,.034);
    for(let i=0;i<6;i++)contact(stairs,-2.08+i*.82,-stairRun,1.97,1.61,.035);
    // 제방길과 임영로의 붉은 등주. 길 쪽에는 긴 조명, 반대편에는 짧은 곡선 팔에 걸린 사각 등.
    function streetLight(parent,x,z,s,height) {
      const post=group(parent,x,height,z,s===1?0:Math.PI);
      rod(post,[0,0,0],[0,5.82,0],.073,copper,true);
      if(height===wallTop) {
        const profile=[[.185,0],[.185,.07],[.163,.118],[.138,.617],[.111,.65],[.096,.79],
          [.122,.84],[.157,1.085],[.15,1.15],[.086,1.21],[.078,1.54]];
        post.add(shade(new THREE.Mesh(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),20),copper)));
        for(const [y,r] of [[.068,.194],[.126,.172],[.622,.147],[.805,.118],[1.21,.099]])
          rod(post,[0,y,0],[0,y+.031,0],r,trim);
      } else {
        contact(post,0,0,.83,.8);
        for(const [a,b,r] of [[0,.16,.24],[.16,.54,.168],[.54,1.06,.137],[1.06,1.29,.185],[1.28,1.53,.103]]) {
          rod(post,[0,a,0],[0,b,0],r,copper,true);
          rod(post,[0,b-.05,0],[0,b,0],r+.018,trim);
        }
      }
      for(const y of [1.56,3.51,3.63,5.21,5.73,5.85])rod(post,[0,y,0],[0,y+.062,0],.108,trim);
      for(const path of [
          [[3.61,0],[3.74,-.28],[3.72,-.57],[3.55,-.82],[3.32,-.93]],
          [[5.18,0],[5.28,.43],[5.61,.79],[5.65,1.28]],
          [[5.56,0],[5.47,.23],[5.48,.65]]]) {
        const curve=new THREE.CatmullRomCurve3(path.map(([y,z])=>V(0,y,z)));
        post.add(shade(new THREE.Mesh(new THREE.TubeGeometry(curve,12,.033,6,false),copper)));
      }
      box(.22,.092,.62,copper,0,5.636,1.47,post);
      box(.169,.051,.482,C.lamp,0,5.577,1.51,post,false);
      box(.239,.448,.239,C.lamp,0,3.089,-.93,post,false);
      for(const y of [2.857,3.312])box(.314,.067,.314,copper,0,y,-.93,post);
      for(const u of [-.119,.119])for(const v of [-.119,.119])box(.032,.45,.032,copper,u,3.084,-.93+v,post,false);
      halo(post,0,3.09,-.93,1.46);halo(post,0,5.55,1.53,1.91);
      pointLight(post,0,4.96,1.5,16,'#ffdaad',9);
    }
    streetLight(quay,8.11,2.91,-1,walk);
    // 계단 앞 횡단보도 쪽 신호등 기둥은 턱을 낮춘 유효 폭 바깥, 방호벽 바로 옆에 둔다.
    const signal=group(quay,wallStart-.113,walk,railZ-.038);
    const pole=M('#535858',{metalness:.28,roughness:.56}), hood=M('#303434');
    rod(signal,[0,-.062,0],[0,.06,0],.096,pole);
    rod(signal,[0,.06,0],[0,3.19,0],.046,pole,true);
    rod(signal,[0,2.34,0],[-.18,2.34,0],.034,pole);
    box(.219,.468,.136,hood,-.17,2.34,0,signal);
    for(const y of [2.232,2.448]) {
      box(.206,.016,.084,hood,-.17,y+.091,.106,signal);
      rod(signal,[-.17,y,.068],[-.17,y,.076],.074,y>2.34?M('#a62c28'):M('#1d2824'));
    }
    strip(avenue,49,.086,-16.4,-4.19,0,line,.014);
    strip(avenue,turnEnd+40.9,.086,(turnEnd-40.9)/2,4.19,0,line,.014);
    // 2026년 5월 제방길 거리뷰와 항공사진. 계단 앞 횡단보도는 차 진행 방향의 두 열이다.
    const arrow=new THREE.Shape();
    arrow.moveTo(0,.15);arrow.lineTo(.106,.003);arrow.lineTo(.047,.003);arrow.lineTo(.047,-.15);
    arrow.lineTo(-.047,-.15);arrow.lineTo(-.047,.003);arrow.lineTo(-.106,.003);arrow.closePath();
    for(const s of [-1,1]) {
      const x=crossX+s*(crossHalf+.047)/2;
      for(let i=-5;i<5;i++)strip(quay,crossHalf-.047,.212,x,s*i*.427,0,paint,.018);
      for(const shift of [-.196,.196]) {
        const mark=paving(quay,arrow,paint,.005,.018);
        mark.position.set(x+shift,.013,s*2.135);mark.rotation.y=s<0?Math.PI:0;
      }
      strip(quay,.232,2.35,crossX+s*stop,-s*1.212,0,paint,.018);
    }
    strip(quay,crossX-crossHalf+70,.084,(crossX-crossHalf-70)/2,0,0,line,.013);
    strip(quay,stop-crossHalf+.116,.084,crossX+(crossHalf+stop+.116)/2,0,0,line,.013);
    const edgeLine=bend(-2.41,4.19);
    strip(quay,edgeLine[0].x-wallStart,.086,(edgeLine[0].x+wallStart)/2,-2.41,0,line,.014);
    for(let i=1;i<edgeLine.length;i++) {
      const a=edgeLine[i-1],b=edgeLine[i];
      strip(quay,a.distanceTo(b)+.007,.086,(a.x+b.x)/2,(a.y+b.y)/2,Math.atan2(a.y-b.y,b.x-a.x),line,.014);
    }
    for (const z of [-.12,.12]) strip(avenue,61,.094,-21.52,z,0,line,.018);
    for (const z of [-2.27,2.27]) for (let i = -11; i <= 1; i++) strip(avenue, 2.38, 0.11, i * 4.36, z, 0, paint, 0.024);
    const bridge = group(avenue, 33.2, 0, 0);
    for (const z of [-4.64,4.64]) {
      box(26.4, walk, .72, curb, 0, walk/2, z, bridge, false);
      railing(bridge,-13.2,13.2,Math.sign(z)*4.87);
    }
    const city = clip(C.city), tops = clip(M('#b0aba2')), muted = clip(M('#9a6359')), greenRoof = clip(M('#76877b'));
    // 이웃집은 지도상 외곽을 유지하고 입면은 채도가 낮은 추정 창호로만 구분한다.
    const recess = clip(M('#756f68')), neighborGlass = clip(M('#788485',{roughness:.49}));
    const casing = clip(M('#d7d3c9'));
    const nbr = (x, z, l, w, h, rot = Math.atan2(-0.85, 0.53), pitched = null) => {
      const n = group(env, x, 0, z, rot);
      box(l, h, w, city, 0, h / 2, 0, n, false);
      const levels=h>=4.8 ? 2:1;
      for(let side=0;side<4;side++) {
        const face = group(n,0,0,0,side*Math.PI*.5);
        const span=side%2 ? w:l, off=(side%2 ? l:w)*.5;
        const bays=Math.max(2,Math.round(span/2.62)), pitch=span/bays;
        box(span,.23,.065,tops,0,.132,off+.027,face,false);
        for(let floor=0;floor<levels;floor++) for(let i=0;i<bays;i++){
          const x=(i-(bays-1)/2)*pitch;
          const entry=!floor && !i && side===0;
          const height=entry?2.06:1.06, y=entry?1.05:(floor+.54)*h/levels;
          const width=entry?1.02:Math.min(1.55,pitch*.59);
          box(width+.12,height+.13,.045,casing,x,y,off+.025,face,false);
          box(width,height,.049,entry?recess:neighborGlass,x,y,off+.041,face,false);
          box(.053,height,.055,casing,x,y,off+.049,face,false);
          if(!entry)box(width+.21,.07,.15,tops,x,y-height*.5-.082,off+.081,face,false);
        }
      }
      if (pitched) {
        snowLayer(n,l+.2,w+.2,0,h,0,.146,(x,z)=>.93*(1-Math.abs(z)/(w/2+.11)));
        const roof = new THREE.Mesh(gableGeo(l + 0.22, w + 0.22, 0.93), pitched);
        roof.position.y = h; roof.receiveShadow = true; n.add(roof);
      } else {
        box(l + 0.1, 0.135, w + 0.1, tops, 0, h + 0.06, 0, n, false);
        snowLayer(n,l+.1,w+.1,0,h+.128,0,.153);
        snowLayer(n,l*.4,w*.44,.22*l,h+.58,.19*w,.112);
        box(0.4 * l, 0.46, 0.44 * w, city, 0.22 * l, h + 0.35, 0.19 * w, n, false);
      }
    };
    nbr(-3.4, -18.7, 13, 4.8, 5.5, along, muted);
    nbr(-12.6, 6.75, 9.1, 4.4, 3.2,along,greenRoof); nbr(-16.4, .51, 4.45, 4.4, 3.2,along,greenRoof);
    nbr(-23.1, -4, 9, 6, 4.5); nbr(-24, 7.1, 7, 5, 4); nbr(-18.6, 11.9, 6.1, 4, 3.6);
    nbr(-11, -16, 7, 5, 3.6); nbr(-21, -18, 8, 7, 5); nbr(-22, -27, 7, 7, 4.5);
    nbr(13,-29,11,7,5.6,along);
    nbr(21,-18.2,13.2,7.2,4.2,along);
    nbr(28.7,-9.1,8.1,7,4.8,along);
    nbr(35.3,-.4,9.1,6.4,4.3,along);
    for (const x of [-13,-7,-1,5,10.5]) {
      decid(quay,x,-3.47,.82,walk);
      contact(quay,x,-3.47,1.58,1.1,walk);
      strip(quay,.9,.71,x,-3.47,0,C.soil,walk+.005);
    }
    // 계단 위쪽으로 높아지는 사진 속 두 화단. 식물은 꽃 색과 줄기 높이만 맞췄다.
    const gold=seasonalLeaf('#ffe88c','#ffcc23',null), pink=seasonalLeaf('#fbc8d1','#ffbed2',null);
    const edgeStone=M('#857d70'), beds=stairs;
    const bedRun=stairRun, slope=2.12/bedRun;
    function planting(parent,x,y,z,color) {
      const h=.19+noise()*.23;
      crown(parent,V(x,y+h*.56,z),.175+noise()*.103,h*.85,decidMats[noise()<.6?0:1],TG.blob);
      for(let j=0;j<4;j++) {
        const a=noise()*6.28, hx=x+.154*Math.cos(a), hz=z+.154*Math.sin(a), hy=y+h+.123*noise();
        crown(parent,V(hx,hy,hz),.065+noise()*.023,.058,color,TG.blob);
      }
    }
    for(const s of [-1,1]) {
      const half=stairW*.5, w=(s<0?-edgeL:edgeR)-half, x=(half+w/2)*s;
      const side = new THREE.Shape();
      side.moveTo(0,0);side.lineTo(bedRun,0);side.lineTo(bedRun,.245);
      side.lineTo(0,.245+slope*bedRun);side.closePath();
      const wall=new THREE.ExtrudeGeometry(side,{depth:w,bevelEnabled:false});wall.rotateY(Math.PI/2);
      const planter=new THREE.Mesh(wall,concrete);planter.position.x=x-w/2;beds.add(shade(planter));
      box(w-.15,.067,Math.hypot(bedRun,2.12),C.soil,x,1.317,-bedRun/2,beds,false).rotation.x=-Math.atan(slope);
      for(const e of [-1,1])box(.094,.139,Math.hypot(bedRun,2.12),edgeStone,x+e*(w/2-.046),1.34,-bedRun/2,beds).rotation.x=-Math.atan(slope);
      snowLayer(beds,w,bedRun,x,1.36,-bedRun/2,.19,(u,v)=>slope*v+.056*drift(u,v));
      for(let i=0;i<40;i++) {
        const z=-bedRun*(i+.5)/40;
        planting(beds,x+(noise()-.5)*(w-.32),2.401+slope*z,z,(i<17||(s<0 && i<24))?gold:pink);
      }
      const planterZ=-bedRun-.36;
      contact(beds,x,planterZ,2.5,1.65,.037);
      box(w,.207,.72,edgeStone,x,.128,planterZ,beds);
      box(w-.138,.036,.62,C.soil,x,.236,planterZ,beds,false);
      snowLayer(beds,w,.72,x,.244,planterZ,.15);
      for(let j=0;j<8;j++)planting(beds,x+(noise()-.5)*(w-.22),.25,planterZ+(noise()-.5)*.49,pink);
    }
    // 임영로 난간과 비스듬한 계단 사이에 남는 삼각형 비탈도 같은 기울기로 이어진다.
    const bankBed=new THREE.Shape(), foot=edgeR+.014;
    const cornerX=(notch[5].x-stairX)*sc, cornerT=-(notch[5].x-stairX)*ss;
    const wideX=4.58, wideT=3.09;
    bankBed.moveTo(foot,.21);bankBed.lineTo(cornerX,cornerT+.04);
    bankBed.lineTo(wideX,wideT);bankBed.lineTo(foot,bedRun);bankBed.closePath();
    const soilSlope=new THREE.ExtrudeGeometry(bankBed,{depth:1,bevelEnabled:false});
    soilSlope.rotateX(-Math.PI/2);
    const points=soilSlope.attributes.position;
    for(let i=0;i<points.count;i++)points.setY(i,points.getY(i)*(.236+slope*(bedRun+points.getZ(i))));
    soilSlope.computeVertexNormals();
    const wedge=new THREE.Mesh(soilSlope,C.soil);beds.add(shade(wedge));
    const snowWedge=soilSlope.clone(), snowPts=snowWedge.attributes.position;
    for(let i=0;i<snowPts.count;i++){
      const x=mix(snowPts.getX(i),3.05,.027),z=mix(snowPts.getZ(i),-3.24,.027);
      const depth=snowPts.getY(i) ? .358+.019*drift(x,z) : .227;
      snowPts.setXYZ(i,x,depth+slope*(bedRun+z),z);
    }
    snowWedge.computeVertexNormals();
    beds.add(shade(new THREE.Mesh(snowWedge,C.snow)));
    for(let i=0;i<48;i++) {
      const t=cornerT+.1+noise()*(bedRun-cornerT-.26);
      const maxX=t<wideT ? mix(cornerX,wideX,(t-cornerT)/(wideT-cornerT)) : mix(wideX,foot,(t-wideT)/(bedRun-wideT));
      const x=mix(foot,maxX,.06+.87*noise()), y=.235+slope*(bedRun-t);
      if(i%4===0) planting(beds,x,y,-t,gold);
      else crown(beds,V(x,y+.135,-t),.22+noise()*.18,.22+noise()*.25,decidMats[i%2],TG.blob);
    }
    // 대문 옆 판재 담장 하부의 가는 식재 띠.
    const border=group(site,-8.823,.034,-1.84);
    box(.633,.104,4.56,edgeStone,0,.052,0,border);
    box(.51,.049,4.44,C.soil,0,.115,0,border,false);
    snowLayer(border,.64,4.56,0,.14,0,.136);
    for(let k=0;k<21;k++)planting(border,(noise()-.5)*.22,.137,-2.1+.202*k,k%6<4?pink:gold);
  }

  // ---------- STUDIO 1941 고양이 10마리 ----------
  // 마당과 테라스를 걷고, 뛰고, 앉아 쉬고, 기지개를 켬. 개비온 담과 나무 벤치 위에서 쉬는 고양이도 있음.
  // 무늬: 흰 바탕에 검은 얼룩, 고등어, 치즈, 삼색. 실제보다 1.5배 크게 그려 멀리서도 보이게.
  const cats = [];
  const COAT = {
    patch: { base: '#f3f1ec', spot: '#2b2826' },
    mackerel: { base: '#8f8a7e', stripe: '#46423b' },
    cheese: { base: '#e2a25c', stripe: '#b5652c' },
    calico: { base: '#f3f1ec', spot: '#2b2826', spot2: '#d6873a' }
  };
  const stripeMat = (base, stripe) => new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true, map: canvasTex((g, n) => {
    g.fillStyle = base; g.fillRect(0, 0, n, n); g.fillStyle = stripe;
    for (let i = 0; i < 9; i++) g.fillRect(0, i * n / 9 + 3, n, n / 26);
  }) });
  const CG = {};
  function patchMat(base, cols, seed, n) {
    const R2 = (k) => { const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    return new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true, map: canvasTex((g, N) => {
      g.fillStyle = base; g.fillRect(0, 0, N, N);
      for (let k = 0; k < n; k++) {
        g.fillStyle = cols[k % cols.length];
        const cx = (0.55 + R2(k) * 0.4) * N, cy = (0.22 + R2(k + 7) * 0.56) * N, rx = (0.09 + R2(k + 13) * 0.12) * N, ry = (0.07 + R2(k + 19) * 0.1) * N;
        for (const dx of [-N, 0, N]) {
          g.beginPath(); g.ellipse(cx + dx, cy, rx, ry, R2(k + 29) * 3, 0, 7); g.fill();
          g.beginPath(); g.ellipse(cx + dx + rx * 0.55, cy + ry * 0.45, rx * 0.6, ry * 0.7, R2(k + 31) * 3, 0, 7); g.fill();
        }
      }
    }) });
  }
  function makeCat(kind, i) {
    const c = COAT[kind];
    const spots = kind === 'calico' ? [c.spot2,c.spot,c.spot2] : c.spot ? [c.spot] : null;
    const fur = c.stripe ? stripeMat(c.base,c.stripe) : patchMat(c.base,spots,i+1,kind==='calico'?5:2+i%3);
    fur.flatShading=false;
    // 앞에서 뒤로 단면을 잇는다. 등 쪽 UV를 유지해 기존 얼룩과 줄무늬가 어깨부터 엉덩이까지 이어진다.
    function profile(rings, n=8) {
      const p=[], uv=[], faces=[];
      rings.forEach(([z,y,w,h],row)=>{
        for (let k=0;k<=n;k++) {
          const a=2*Math.PI*k/n;
          p.push(-w*Math.cos(a),y-h*Math.sin(a),z);
          uv.push(k/n,1-row/(rings.length-1));
          if (k<n && row) {
            const b=(row-1)*(n+1)+k;
            faces.push(b,b+n+1,b+1,b+1,b+n+1,b+n+2);
          }
        }
      });
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(faces); geo.computeVertexNormals();
      const normals=geo.attributes.normal;
      for (let j=0;j<normals.count;j+=n+1) {
        const v=new THREE.Vector3().fromBufferAttribute(normals,j)
          .add(new THREE.Vector3().fromBufferAttribute(normals,j+n)).normalize();
        normals.setXYZ(j,v.x,v.y,v.z); normals.setXYZ(j+n,v.x,v.y,v.z);
      }
      return geo;
    }
    if (!CG.torso) {
      CG.torso=profile([
        [.256,.059,.003,.004],[.233,.039,.048,.061],[.199,.015,.067,.084],
        [.155,.005,.081,.098],[.087,-.005,.079,.094],[.008,-.002,.071,.082],
        [-.065,.012,.064,.074],[-.124,.015,.076,.087],[-.168,.01,.084,.098],
        [-.208,.005,.072,.081],[-.236,.003,.048,.054],[-.249,0,.002,.003]
      ],12);
      CG.face=profile([
        [.087,-.018,.002,.002],[.08,-.018,.023,.016],[.071,-.014,.04,.029],
        [.061,-.004,.059,.046],[.042,.005,.073,.06],[.016,.008,.079,.068],
        [-.022,.01,.071,.062],[-.06,.001,.048,.045],[-.073,-.006,.001,.001]
      ],14);
      CG.detail=M('#fff',{vertexColors:true,side:THREE.DoubleSide,flatShading:false});
      CG.pelts=new Map();
    }
    function solid(color) {
      if (!CG.pelts.has(color)) CG.pelts.set(color,M(color,{flatShading:false}));
      return CG.pelts.get(color);
    }
    function add(parent,geometry,material) {
      const mesh=new THREE.Mesh(geometry,material);
      parent.add(mesh); return mesh;
    }
    const root=new THREE.Group(), bodyG=new THREE.Group(), head=new THREE.Group();
    root.add(bodyG); bodyG.position.y=.2;
    add(bodyG,CG.torso,fur);
    head.position.set(0,.083,.247); bodyG.add(head);
    const headMat=spots && i%3===0 ? patchMat(c.base,[c.spot],i+9,1) : solid(c.base);
    headMat.flatShading=false;
    add(head,CG.face,headMat);
    // 귀, 눈, 코가 하나의 작은 메시를 공유한다. 눈꼬리는 볼의 곡면을 따라 뒤로 눕힌다.
    const points=[], colors=[];
    function triangle(a,b,d,color) {
      const tint=new THREE.Color(color);
      for (const v of [a,b,d]) { points.push(...v); colors.push(tint.r,tint.g,tint.b); }
    }
    for (const s of [-1,1]) {
      const rim=kind==='calico' ? (s>0?c.spot:c.spot2) :
        kind==='patch' && s===(i%2?1:-1) ? c.spot : c.base;
      const a=[s*.014,.064,.035], b=[s*.078,.041,.013], d=[s*.064,.117,-.012], e=[s*.052,.043,-.034];
      triangle(a,b,d,rim); triangle(a,d,e,rim); triangle(b,e,d,rim); triangle(a,e,b,rim);
      triangle([s*.026,.067,.034],[s*.069,.053,.018],[s*.061,.104,.001],'#cb8e85');
      // 얼굴 곡면을 따라 양 끝이 가늘어지는 눈, 홍채, 동공과 작은 반사광을 겹친다.
      const eye=(u,v,d)=>[s*(.031+u),.009+v+.23*u,.074-.47*u-.16*v+d];
      function iris(w,h,z,color) {
        const center=eye(0,0,z);
        for (let j=0;j<12;j++) {
          const pt=a=>eye(w*Math.cos(a),h*Math.sin(a),z-.0014*Math.cos(a)**2);
          triangle(center,pt(j*Math.PI/6),pt((j+1)*Math.PI/6),color);
        }
      }
      iris(.0143,.0107,.0001,'#352d23');
      iris(.0117,.0087,.0013,i%2?'#bec080':'#ddb768');
      iris(.0068,.0089,.0026,'#181713');
      triangle(eye(-.005,.002,.0036),eye(-.002,.007,.0036),eye(.001,.003,.0036),'#ffffff');
      for (const dy of [-.004,.004]) {
        triangle([s*.016,-.017+dy,.082],[s*.016,-.019+dy,.082],[s*.074,-.022+dy*2,.074],'#b4a99d');
      }
    }
    triangle([-.009,-.009,.086],[.009,-.009,.086],[0,-.017,.089],'#b06e69');
    for(const s of [-1,1]) {
      triangle([0,-.016,.089],[0,-.021,.089],[s*.011,-.023,.084],'#765851');
    }
    const details=new THREE.BufferGeometry();
    details.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    details.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    details.computeVertexNormals(); add(head,details,CG.detail);
    const legs=[catLeg(true,1,solid(c.base)),catLeg(true,-1,solid(c.base)),
      catLeg(false,1,solid(c.base)),catLeg(false,-1,solid(c.base))];
    const tail=catTail(solid(c.spot || c.stripe));
    root.add(...legs,tail);
    const blob=add(root,new THREE.PlaneGeometry(.32,.63),blobMat);
    blob.rotation.x=-Math.PI/2; blob.position.y=.012;
    root.scale.setScalar(1.5);
    return {root,bodyG,head,legs,tail,seed:i*1.7};
  }
  // 화단과 가구를 피해 다니는 통로. 테라스와 자갈 마당은 가운데 두 단으로만 잇는다.
  const walks = [
    [-8.18,-18.5], [-6.6,-18.5], [-5.05,-18.5], [-5.05,-16.6], [-5.05,-12.1],
    [-5.4,-10.1], [-5.4,-8.1], [-5.4,-6.25], [-3.55,-5.7], [-3.55,-2], [1,-1.4],
    [1.5,-5.9], [4.55,-7.4], [5.5,-11], [5.5,-15.5], [5.5,-18.7],
    [-8.15,-12.1], [-7.4,-10.5], [-2.55,-10.6], [-2.55,-14.6], [-2.55,-18.5],
    [-.75,-18.5], [1.2,-18.5], [-3.8,-11.4], [1,-10.5]
  ];
  const paths = walks.map(() => []);
  for (const route of [[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],[4,17,16],[5,17],[8,11],[6,12],[5,18,19,20,21,22],[2,20],[4,23,18,24]]) {
    for (let i = 1; i < route.length; i++) {
      const a = route[i-1], b = route[i]; paths[a].push(b); paths[b].push(a);
    }
  }
  const pawLift = c => state.season === 'snow' ? (c.perch && c.x > 3 ? .093 : .058) : 0;
  function footHeight(x,z) {
    if (x > 3) return .02;
    return .02 + .36 * THREE.MathUtils.smoothstep(-z,8.26,9.36);
  }
  // 몸 중심은 위의 완만한 곡선을 따르고, 네 발은 개별 돌판 상면을 짚는다.
  function pawHeight(x,z) {
    if (x>3 || z>-8.4) return .02;
    if (z<=-9.2) return .38;
    if (x < -6.4 || x > -4.4) return .02;
    return z<=-8.8 ? .28 : .16;
  }
  function catGo(c, run) {
    const next = paths[c.node].filter(n => n !== c.last);
    const id = next.length ? next[Math.floor(rand() * next.length)] : c.last;
    c.last = c.node; c.node = id;
    c.path = [walks[id]]; c.state = run ? 'run' : 'walk';
  }
  function buildCats(g) {
    const kinds = ['patch', 'mackerel', 'patch', 'mackerel', 'cheese', 'patch', 'mackerel', 'calico', 'patch', 'mackerel'];
    kinds.forEach((kind, i) => {
      const c = makeCat(kind, i);
      c.node = [1, 3, 23, 0, 10, 12, 15, 20, 0, 5][i];
      [c.x, c.z] = walks[c.node]; c.y = footHeight(c.x,c.z); c.h = rand() * Math.PI * 2;
      c.t = rand() * 3; c.pose = {sit:0,loaf:0,step:0,run:0}; c.phase = rand() * 6;
      if (i === 3) Object.assign(c, { perch: true, x: 3.4, z: -15, y: 0.75, h: 0 });                 // 개비온 담 위
      if (i === 8) Object.assign(c, { perch: true, x: -4.7, z: -4, y: 0.45, h: 0.3 });              // 나무 벤치 위
      c.state = c.perch ? 'loaf' : ['sit', 'walk', 'stretch', 'run'][i % 4];
      c.dur = 2 + rand() * 3;
      if (c.state === 'walk' || c.state === 'run') catGo(c, c.state === 'run');
      c.root.position.set(c.x, c.y + pawLift(c), c.z); c.root.rotation.y = c.h;
      g.add(c.root); cats.push(c);
    });
    if (reduceMotion) { cats.forEach(c => { c.state = c.perch ? 'loaf' : 'sit'; c.dur = Infinity; }); } // 동작 줄이기: 앉아 있기만
    for (const c of cats) {
      c.pose.sit=+(c.state==='sit');c.pose.loaf=+(c.state==='loaf');
    }
    updateCats(0,0);
  }
  function catNext(c) {
    c.t = 0;
    if (c.perch) { c.state = rand() < 0.3 ? 'stretch' : 'loaf'; c.dur = c.state === 'stretch' ? 2.6 : 5 + rand() * 6; return; }
    const r = rand();
    if (r < 0.32) { c.state = 'sit'; c.dur = 3 + rand() * 4; }
    else if (r < 0.5) { c.state = 'stretch'; c.dur = 2.6; }
    else catGo(c, r > 0.84);
  }
  const ease = (k) => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
  // 발끝, 발목, 무릎, 어깨를 잇는 단면을 각 자세에서 따로 정한다.
  // 좌표는 몸 중심 기준 진행 방향(z), 바닥 기준 높이(y), 좌우 너비와 앞뒤 두께.
  const legProfile={
    fore:[
      [.15,.256,.017,.019],[.145,.219,.037,.046],[.14,.169,.033,.038],
      [.13,.117,.024,.026],[.15,.064,.016,.018],[.15,.035,.016,.017],
      [.162,.025,.022,.029],[.166,.008,.024,.033],[.166,.002,.017,.026]
    ],
    hind:[
      [-.162,.256,.018,.018],[-.155,.224,.041,.057],[-.138,.18,.044,.057],
      [-.128,.135,.043,.046],[-.15,.103,.031,.035],[-.186,.068,.019,.021],
      [-.162,.031,.016,.018],[-.146,.025,.023,.031],[-.143,.008,.024,.034],[-.143,.002,.016,.026]
    ],
    brace:[
      [.086,.323,.015,.021],[.091,.281,.04,.048],[.109,.224,.033,.039],
      [.115,.172,.026,.025],[.142,.086,.018,.019],[.147,.038,.017,.017],
      [.162,.025,.022,.029],[.166,.008,.024,.033],[.166,.002,.017,.026]
    ],
    haunch:[
      [-.125,.191,.018,.022],[-.113,.165,.044,.068],[-.093,.123,.052,.096],
      [-.091,.087,.055,.104],[-.103,.055,.049,.098],[-.112,.028,.04,.091],
      [-.099,.014,.026,.069],[-.052,.03,.026,.061],[-.038,.008,.026,.056],[-.04,.002,.019,.04]
    ]
  };
  // 각 다리의 표면을 관절 사이에서 이어 발이 땅을 뚫지 않게 한다.
  function catLeg(front,side,mat) {
    const standing=front?legProfile.fore:legProfile.hind, resting=front?legProfile.brace:legProfile.haunch;
    const geo=new THREE.BufferGeometry(), n=8, indices=[];
    const pos=new THREE.BufferAttribute(new Float32Array(standing.length*n*3),3);
    pos.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('position',pos);
    for(let i=1;i<standing.length;i++) for(let j=0;j<n;j++) {
      const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;
      indices.push(a,b,a+n,b,b+n,a+n);
    }
    geo.setIndex(indices);
    const obj=new THREE.Mesh(geo,mat);
    obj.frustumCulled=false;
    let previous;
    obj.pose=(seated,loaf,step,lift,bend,stretch)=>{
      const key=[seated,loaf,step,lift,bend,stretch];
      if(previous && key.every((x,i)=>Math.abs(x-previous[i])<.0001)) return;
      previous=key;
      for(let i=0;i<standing.length;i++){
        const q=standing[i],r=resting[i];
        let [z,y,w,h]=q.map((v,k)=>v+(r[k]-v)*seated);
        const foot=ease(i/(standing.length-3));
        const hip=1-foot;
        // 웅크릴 때 발끝은 가슴 안쪽으로 모으고, 기지개를 켜면 앞발이 먼저 나간다.
        y *= 1-loaf*.5;
        z+=loaf*foot*(front?-.076:.074);
        y=Math.max(.0015,y+hip*bend)+lift*foot;
        z+=step*foot+stretch*(.25+.75*foot);
        const x=side*((front?.043:.046)+seated*(front?-.004:.018)+loaf*.007);
        for(let j=0;j<n;j++){
          const a=Math.PI*2*j/n;
          pos.setXYZ(i*n+j,x+w*Math.cos(a),y,z+h*Math.sin(a));
        }
      }
      pos.needsUpdate=true;geo.computeVertexNormals();
    };
    obj.pose(0,0,0,0,0,0);
    return obj;
  }
  // 한 줄로 이어진 꼬리. 엉덩이를 따라 뿌리를 낮추고 끝부터 옆으로 감는다.
  function catTail(mat) {
    const geo=new THREE.BufferGeometry(),rings=13,n=6,idx=[];
    const pos=new THREE.BufferAttribute(new Float32Array(rings*n*3),3);
    pos.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('position',pos);
    for(let i=1;i<rings;i++) for(let j=0;j<n;j++){
      const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;
      idx.push(a,b,a+n,b,b+n,a+n);
    }
    geo.setIndex(idx);
    const tail=new THREE.Mesh(geo,mat);tail.frustumCulled=false;
    const chain=Array.from({length:rings},()=>V(0,0,0)),axis=V(0,0,0),u=V(0,0,0),v=V(0,0,0);
    tail.pose=(seated,loaf,run,phase,breath)=>{
      const rest=seated+loaf, side=phase>8?-1:1;
      for(let i=0;i<rings;i++){
        const t=i/(rings-1), p=chain[i], bend=t*t, swing=Math.sin(breath*1.61+phase-2*t);
        const trunk=.207-.113*seated-.096*loaf;
        const y=trunk+.28*bend-.024*Math.sin(t*Math.PI)-.225*run*t;
        p.set(.067*bend*swing,y,-.195-.29*t+.17*bend*bend);
        const angle=t*3.54;
        const wrapX=side*(.13*(1-Math.cos(angle))*.72+.016*bend*swing);
        const wrapZ=-.182-.098*Math.sin(angle)+.187*bend;
        p.x+=(wrapX-p.x)*rest;
        // 꼬리가 뒷다리를 통과하지 않도록 옆으로 먼저 내리고 앞쪽으로 감는다.
        p.z+=(wrapZ-p.z)*ease((rest-.4)/.6);
        p.y=Math.max(.019,y+(.021+(trunk-.021)*Math.pow(1-t,6)+.008*bend*(1+swing)-y)*rest);
      }
      for(let i=0;i<rings;i++){
        axis.subVectors(chain[Math.min(i+1,rings-1)],chain[Math.max(i-1,0)]).normalize();
        u.set(1,0,0).cross(axis).normalize();v.crossVectors(axis,u);
        const r=i===rings-1?.001:.022-.006*i/(rings-1);
        for(let j=0;j<n;j++){
          const a=j*Math.PI*2/n,pt=chain[i],b=r*Math.cos(a),d=r*Math.sin(a);
          pos.setXYZ(i*n+j,pt.x+u.x*b+v.x*d,pt.y+u.y*b+v.y*d,pt.z+u.z*b+v.z*d);
        }
      }
      pos.needsUpdate=true;geo.computeVertexNormals();
    };
    return tail;
  }
  function updateCats(dt,time) {
    for (const c of cats) {
      c.t+=dt;
      const p=c.pose, walking=c.state==='walk'||c.state==='run',run=c.state==='run';
      // 몸을 일으키는 동안 위치는 고정한다. 회전이 끝나갈 때 걸음을 내딛는다.
      const to=(v,target,t)=>v+THREE.MathUtils.clamp(target-v,-dt/t,dt/t);
      p.sit=to(p.sit,+(c.state==='sit'),walking?.66:.84);
      p.loaf=to(p.loaf,+(c.state==='loaf'),.83);
      const sit=ease(p.sit),loaf=ease(p.loaf);
      const stretch=c.state==='stretch'?(1-sit-loaf)*ease(c.t/.65)*(1-ease((c.t-1.18)/.54)):0;
      const rear=c.state==='stretch'?ease((c.t-1.37)/.45)*(1-ease((c.t-2.04)/.49)):0;
      let distance=0;
      if(walking) {
        const [tx,tz]=c.path[0],dx=tx-c.x,dz=tz-c.z,dist=Math.hypot(dx,dz);
        const load=1-ease((sit+loaf)/.55),angle=Math.atan2(dx,dz)-c.h;
        const turn=Math.atan2(Math.sin(angle),Math.cos(angle)),limit=dt*(run?5.4:3.6)*load;
        c.h+=THREE.MathUtils.clamp(turn,-limit,limit);
        const speed=(run?2.05:.57)*load*(.18+.82*ease((1.76-Math.abs(turn))/1.27));
        distance=Math.min(dist,speed*dt);c.x+=Math.sin(c.h)*distance;c.z+=Math.cos(c.h)*distance;
        c.y=footHeight(c.x,c.z);
        if(dist<.146)catNext(c);
      } else if(c.t>c.dur) catNext(c);
      const stride=.351+.298*ease(p.run);
      c.phase+=distance/stride*Math.PI*2;
      p.step=to(p.step,walking && sit+loaf<.32?1:0,.2);
      p.run=to(p.run,run?1:0,.31);
      const gait=ease(p.step),breath=Math.sin(time*2.73+c.seed)*.0027;
      const sin=Math.sin(c.h), cos=Math.cos(c.h);
      const slope=c.perch ? 0 : (footHeight(c.x-.23*sin,c.z-.23*cos)-footHeight(c.x+.23*sin,c.z+.23*cos))/.46;
      const pitch=-.704*sit+.54*slope+.307*stretch-.195*rear+.049*loaf+.07*Math.sin(c.phase)*p.run;
      const lift=breath+.005*sit-.093*loaf-.041*stretch-.017*rear+(.006+.016*p.run)*gait*Math.cos(c.phase*2);
      c.bodyG.rotation.x=pitch;c.bodyG.position.set(0,.2+lift,-.039*sit);
      c.bodyG.scale.set(1+.11*loaf,1+.06*sit,1-.066*sit);
      c.head.position.set(0,.083-.023*sit-.054*loaf,.247+.028*sit-.038*loaf);
      c.head.rotation.x=-pitch*.91+.093*loaf+.039*Math.sin(time*1.14+c.seed);
      c.head.rotation.y=(.12+.47*sit+.25*loaf)*Math.sin(time*.63+c.seed);
      c.head.rotation.z=.052*sit*Math.sin(time*1.14+c.seed);
      c.legs.forEach((leg,j)=>{
        const f=j<2, phase=[0,.5,.69,.19][j]*(1-p.run)+[0,.096,.53,.61][j]*p.run;
        const t=(c.phase/(Math.PI*2)+phase)%1,contact=.61-.17*p.run;
        // 지지 구간에는 발을 진행과 반대로 같은 속도로 보내 바닥 위에 고정한다.
        const q=THREE.MathUtils.clamp((t-contact)/(1-contact),0,1);
        const step=((t<contact ? .5-t/contact : ease(q)-.5)*contact*stride/1.5)*gait;
        const raise=Math.sin(q*Math.PI)*gait*(.044+.04*p.run);
        let ground=0;
        if (!c.perch && c.z>-10.15 && c.z<-7.49 && c.x<2.4) {
          const side=(j%2?-1:1)*((f?.043:.046)+sit*(f?-.004:.018)+loaf*.007)*1.5;
          const reach=((f?.166:-.143+.103*sit)+loaf*(f?-.076:.074)+(f?.142*stretch:-.127*rear))*1.5;
          const floor=d=>pawHeight(c.x+sin*(reach+d)+cos*side,c.z+cos*(reach+d)-sin*side);
          let y=floor(step*1.5);
          if (q>0 && gait>.95) {
            // 뒤에서 떼는 발과 앞쪽에 놓일 발의 지면을 예측해 단을 넘기 전에 발을 든다.
            const a=floor(-stride*(contact*.5+q*(1-contact)));
            const b=floor(stride*(contact*.5+(1-q)*(1-contact)));
            const blend=b>a ? ease(q*2) : ease(q*2-1);
            y=a+(b-a)*blend;
          }
          ground=(y-c.y)/1.5;
        }
        leg.pose(sit,loaf,step,raise+ground,(f?-.078*stretch+.015*rear:.009*stretch-.047*rear),f?.142*stretch:-.127*rear);
      });
      c.tail.pose(sit,loaf,p.run,c.seed,time);
      c.root.position.set(c.x,c.y+pawLift(c),c.z);c.root.rotation.y=c.h;
    }
  }

  // ---------- 태양 위치 (근사식, 한국 표준시) ----------
  function sunPos(month, day, hour) {
    const [LAT,LON]=LOCATIONS[state.place];
    const rad = Math.PI / 180;
    const d = (Date.UTC(2026, month - 1, day, 0, 0) + (hour - 9) * 3600000 - Date.UTC(2000, 0, 1, 12)) / 86400000;
    const g = (357.529 + 0.98560028 * d) % 360, q = (280.459 + 0.98564736 * d) % 360;
    const L = q + 1.915 * Math.sin(g * rad) + 0.020 * Math.sin(2 * g * rad), e = 23.439 - 0.00000036 * d;
    const ra = Math.atan2(Math.cos(e * rad) * Math.sin(L * rad), Math.cos(L * rad)) / rad;
    const dec = Math.asin(Math.sin(e * rad) * Math.sin(L * rad));
    const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
    const H = (((gmst * 15 + LON - ra) % 360) + 540) % 360 - 180;
    const lat = LAT * rad, h = H * rad;
    const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h));
    let az = Math.atan2(-Math.sin(h), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(h));
    if (az < 0) az += Math.PI * 2;
    return { alt, az };
  }
  // 계절별로 지평선을 지나는 시각은 장소가 바뀔 때만 다시 구한다.
  const sunTable = new Map();
  function daylightHours() {
    const tag = state.place + '/' + state.season;
    if (!sunTable.has(tag)) {
      const cross = (lo, hi, rises) => {
        for (let i=0; i<12; i++) {
          const mid = (lo + hi)/2;
          if ((sunPos(...SEASON_DATE[state.season],mid).alt > 0) === rises) hi=mid;
          else lo=mid;
        }
        return (lo+hi)/2;
      };
      sunTable.set(tag,[cross(3,10,true),cross(15,22,false)]);
    }
    return sunTable.get(tag);
  }
  function presetHour(name) {
    const [rise,set] = daylightHours();
    return {dawn:rise+.32, day:14, evening:set-.35, night:22}[name];
  }
  function fmtHour(hour) {
    const min = Math.round(hour*60);
    return [Math.floor(min/60),min%60].map(n=>String(n).padStart(2,'0')).join(':');
  }

  // 카메라가 움직여도 하늘의 방향은 월드 기준으로 유지한다.
  const horizon = new THREE.Color(), zenith = new THREE.Color(), sunlight = V(0,1,0);
  const skyData = { horizon:{value:horizon}, zenith:{value:zenith}, sunlight:{value:sunlight},
    twilight:{value:0}, daylight:{value:1} };
  function makeSky() {
    const mat = new THREE.ShaderMaterial({
      uniforms:skyData, side:THREE.BackSide, depthWrite:false,
      vertexShader:`
        varying vec3 sight;
        void main() {
          sight = position;
          vec4 clip = projectionMatrix * vec4(mat3(viewMatrix)*position,1.);
          gl_Position = clip.xyww;
        }`,
      fragmentShader:`
        varying vec3 sight;
        uniform vec3 horizon, zenith, sunlight;
        uniform float twilight, daylight;
        void main() {
          vec3 d = normalize(sight);
          float up = max(0.,d.y);
          float k = max(0.,dot(d,sunlight));
          vec3 col = mix(horizon,zenith,1.-exp(-3.35*up));
          col += twilight*vec3(1.25,.36,.07)*pow(k,6.)*exp(-3.2*up);
          col += (daylight+.5*twilight)*vec3(1.,.78,.51)*(.23*pow(k,16.)+.57*pow(k,170.));
          col += vec3(3.,2.2,1.1)*smoothstep(.99990,.99997,k)*smoothstep(-.012,.05,sunlight.y);
          // 원경에서 판 아래가 보일 때 지평선 아래쪽 명도를 조금 낮춘다.
          col *= .91+.09*smoothstep(-.65,.0,d.y);
          gl_FragColor = vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1,24,12),mat);
    sky.frustumCulled = false; sky.renderOrder=900; scene.add(sky);
  }
  const player = root.querySelector('.ex-player'), slider = player.querySelector('[data-hour]');
  const clock = root.querySelector('.ex-clock'), playButton = player.querySelector('.ex-play');
  const speedButton = player.querySelector('.ex-speed');
  const walkButton = root.querySelector('.ex-walk');
  let playing = false, speed = 1, lightTween = null, snapping = false, solarHour = state.hour;
  let lastSky='', lastSite='';
  const sunColor = new THREE.Color(), nightSky = new THREE.Color('#192644'), noonSky = new THREE.Color('#74b4e3');
  const nightFog = new THREE.Color('#384765'), noonFog = new THREE.Color('#d2e4ea');
  const blue = new THREE.Color('#b9d8fb'), sand = new THREE.Color('#a7937c');
  const smooth = THREE.MathUtils.smoothstep;

  function illuminate(hour) {
    const {alt,az} = sunPos(...SEASON_DATE[state.season],hour), deg=alt*180/Math.PI;
    const day = smooth(deg,-9,11), amber = smooth(deg,-9,-1)*(1-smooth(deg,1,15));
    const lamps = 1-smooth(deg,-3,9), lit=deg<4;
    sunlight.set(Math.sin(az)*Math.cos(alt),Math.sin(alt),-Math.cos(az)*Math.cos(alt));
    // 좁은 마당에서는 같은 해상도를 처마와 창살, 수목 그림자에 집중한다.
    const sw=state.place==='s1941', forest=state.place==='forest';
    const extent=sw ? 46 : forest ? 33 : 23;
    if (sun.shadow.camera.right!==extent) {
      Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent});
      sun.shadow.normalBias=extent*.00058;
      sun.shadow.camera.updateProjectionMatrix();
    }
    sun.target.position.set(PLOTS[state.place]+(forest?-4:0),0,sw?-2:-4);
    sun.position.copy(sunlight).multiplyScalar(180).add(sun.target.position);
    sun.color.set('#ff995a').lerp(sunColor.set('#fff2da'),smooth(deg,0,24));
    sun.intensity = smooth(deg,-.6,5)*(1.55+1.23*smooth(deg,4,43));
    hemi.color.set('#92abd9').lerp(blue,day);
    hemi.groundColor.set('#554e64').lerp(sand,day);
    hemi.intensity = .69 + .96*day + .24*amber;
    skyData.daylight.value = day; skyData.twilight.value = amber;
    horizon.copy(nightFog).lerp(noonFog,day).lerp(sunColor.set('#f5b486'),amber*.68);
    zenith.copy(nightSky).lerp(noonSky,day).lerp(sunColor.set('#767fa4'),amber*.42);
    scene.fog.color.copy(horizon);
    // 근경의 명암은 보존하고 먼 산과 시가지 경계만 옅게 한다.
    scene.fog.near=sw ? 38 : forest ? 33 : 32;
    scene.fog.far=sw ? 340 : forest ? 117 : 126;
    C.lamp.emissiveIntensity = 4.5*lamps;
    glowMat.opacity = .52*lamps;
    sprays.forEach(m=>{m.emissiveIntensity = .004+day*.195;});
    const folded = lit || state.season==='snow';
    R.umbrellas.open.forEach(m=>{m.visible=!folded;});
    R.umbrellas.folded.visible=folded;
    R.points.forEach(l=>{l.visible=lamps>.001; l.intensity=l.userData.power*lamps;});
    R.glows.forEach(g=>{g.visible=lamps>.001;});
    // 큐브맵은 계절과 점등 구간이 바뀔 때만 다시 찍고 그 사이에는 셰이더에서 보간한다.
    setGlass(lit,day);
    glassUniforms.lit.value=lamps;
    if (sun.intensity || !playing) renderer.shadowMap.needsUpdate = true;
    solarHour=hour;
    return {deg,az,lit};
  }
  function applyTime(dur=0) {
    const [rise,set] = daylightHours(), hour=state.hour, hh=fmtHour(hour);
    const site = state.place+'/'+state.season;
    if (lastSite!==site) {
      player.style.setProperty('--dawn', (100*rise/24)+'%');
      player.style.setProperty('--dusk', (100*set/24)+'%');
      root.querySelector('.ex-sun2').textContent='일출 '+fmtHour(rise)+' · 일몰 '+fmtHour(set);
      lastSite=site;
    }
    lightTween = dur && !reduceMotion && !playing ? {from:solarHour,to:hour,t0:performance.now(),dur} : null;
    const deg = lightTween ? sunPos(...SEASON_DATE[state.season],hour).alt*180/Math.PI : illuminate(hour).deg;
    const mode = deg < -5 ? 'night' : deg < 9 ? 'evening' : 'day';
    state.lit=deg<4;
    const sky = mode+(hour<12?'am':'pm');
    if (sky!==lastSky) {
      ['day','evening','night'].forEach(c=>{root.classList.toggle('is-'+c,c===mode); fsEl?.classList.toggle('is-'+c,c===mode);});
      clock.dataset.sky = mode==='night'?'moon':mode==='evening'?'dusk':'sun';
      clock.querySelector('.ex-sky-name').textContent=mode==='night'?'밤':mode==='evening'?(hour<12?'해 뜰 녘':'해 질 녘'):(hour<12?'아침':'낮');
      lastSky=sky;
    }
    if (slider.valueAsNumber!==hour) slider.value=hour;
    if (clock.querySelector('time').textContent!==hh) {
      clock.querySelector('time').textContent=hh;
      clock.setAttribute('aria-label','햇빛과 시간, '+hh);
      slider.setAttribute('aria-valuetext',hh);
      player.querySelector('time').textContent=hh;
    }
  }
  function setPlaying(on) {
    playing=on;
    if (on) {state.preset=null; syncButtons(); lastT=performance.now();}
    playButton.setAttribute('aria-pressed',String(on));
    playButton.setAttribute('aria-label',on?'타임랩스 일시 정지':'타임랩스 재생');
    playButton.title=on?'일시 정지':'하루를 타임랩스로 보기';
    kick();
  }
  function setupPlayer() {
    playButton.onclick=()=>setPlaying(!playing);
    speedButton.onclick=()=>{
      speed = speed===1 ? 2 : speed===2 ? .5 : 1;
      speedButton.textContent=speed+'×';
      speedButton.title='재생 속도 변경 · 하루 '+(60/speed)+'초';
      speedButton.setAttribute('aria-label',speedButton.title);
    };
    slider.addEventListener('pointerdown',()=>setPlaying(false));
    slider.addEventListener('input',()=>{
      setPlaying(false);
      state.hour=slider.valueAsNumber; state.preset=null;
      const wasLit=state.lit; applyTime(); syncButtons();
      if (wasLit!==state.lit) renderInfo();
    });
  }
  function advanceTime(dt,now) {
    if (playing) {
      const wasLit=state.lit;
      state.hour=(state.hour+dt*speed*24/60)%24;
      applyTime();
      if (wasLit!==state.lit) renderInfo();
    } else if (lightTween) {
      const {from,to,t0,dur}=lightTween, k=smooth(now-t0,0,dur);
      if (k>=1) lightTween=null;
      illuminate(from+(to-from)*k);
    }
  }
  // 빛이 비치는 곳과 그늘에서 농도가 다른 옅은 눈발. 지붕 아래에서는 보이지 않게 한다.
  function addFlurries() {
    if (reduceMotion) return;
    let counter=2701;
    const random=()=> (counter=counter*16807%2147483647)/2147483647;
    const uniforms = { seconds:breeze, daylight:skyData.daylight };
    const mat=new THREE.ShaderMaterial({
      uniforms, transparent:true, depthWrite:false,
      vertexShader:`
        uniform float seconds;
        attribute vec2 flake;
        varying float alpha;
        void main() {
          vec3 p=position;
          float h=mod(p.y-seconds*(.65+flake.x*.68),16.);
          float t=seconds*(.59+flake.x*.23)+p.z;
          p.y=h;
          p.xz+=vec2(.38*sin(t)+.33*sin(.28*t+p.x),.39*cos(t*.79+p.x));
          vec4 view=modelViewMatrix*vec4(p,1.);
          float r=max(1.,-view.z);
          gl_PointSize=clamp((7.+flake.x*10.)/r,1.,4.2);
          alpha=smoothstep(flake.y,flake.y+.58,h)*(1.-smoothstep(13.,16.,h))*
            (.24+.59*flake.x)*smoothstep(.52,1.82,r)*(1.-smoothstep(23.,67.,r));
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`
        uniform float daylight;
        varying float alpha;
        void main(){
          float soft = 1.-smoothstep(.12,.5,length(gl_PointCoord-.5));
          gl_FragColor=vec4(mix(vec3(.65,.75,.91),vec3(.98,.99,1.),daylight),alpha*soft);
        }`
    });
    leafCycle.set(mat,{snow:'#ffffff'});
    mat.color = new THREE.Color();
    // 박공의 외곽과 처마를 포함해 지붕 안쪽에는 눈발이 들지 않게 한다.
    function covered(key,x,z) {
      const inside=(cx,cz,a,w,d)=>{
        const u=x-cx,v=z-cz;
        return Math.abs(u*Math.cos(a)-v*Math.sin(a))<w && Math.abs(u*Math.sin(a)+v*Math.cos(a))<d;
      };
      if (key==='forest') return inside(-12.1,1.6,-.37,8.13,3.92) || inside(4,0,-Math.PI/2-.31,8.13,3.92);
      if (key==='s1941') return inside(-6.8,-29,0,10.1,8.4) || inside(-11.8,-13.4,0,3.34,6.94);
      const a=2.13,u=(x+2)*Math.cos(a)-(z+4)*Math.sin(a),v=(x+2)*Math.sin(a)+(z+4)*Math.cos(a);
      return (u>1.94 && u<9.65 && v>-6.8 && v<12.94) || (Math.abs(u)<9.71 && (v>5.92 || v< -4.94));
    }
    for(const g of R.plots) {
      const key=g.userData.place, pos=[], attrs=[];
      for(let i=0; i<(coarse?2500:4400); i++) {
        const x=(random()-.5)*49, z=(random()-.5)*(key==='s1941'?85:46)-(key==='forest'?4:0);
        pos.push(x,random()*16,z);
        attrs.push(random(),covered(key,x,z)?5.85:.22);
      }
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      geo.setAttribute('flake',new THREE.Float32BufferAttribute(attrs,2));
      const snow=new THREE.Points(geo,mat);
      snow.renderOrder=4;g.add(snow);
    }
  }
  // ---------- 상태 반영 ----------
  function applySeason() {
    const s = state.season;
    R.ground.forEach(({ m, kind }) => m.color.set(SEASON[kind][s]));
    if (s === 'snow') buildSnow();
    for (const [mat, colors] of leafCycle) {
      mat.visible = !!colors[s];
      if (mat.visible) mat.color.set(colors[s]);
    }
    C.conifer.color.set(s==='spring' ? '#466b50' : s==='snow' ? '#25473e' : '#305741');
    C.snow.visible = s === 'snow';
    cats.forEach(c => { c.root.position.y = c.y + pawLift(c); });
    for (const mat of R.flowers) mat.visible = s === 'green';
    if (renderer) renderer.shadowMap.needsUpdate = true;
  }
  // ---------- 모임 조건 ----------
  function matchOf(place) {
    const sp = SPEC[place], f = state.f, notes = []; let st = 'ok';
    const worse = (a) => { if (a === 'no' || (a === 'maybe' && st === 'ok')) st = a; };
    if (f.people) { const [a, t] = sp.people(Number(f.people)); worse(a); notes.push(t); }
    if (f.use) { const okUse = sp.uses.includes(f.use); worse(okUse ? 'ok' : 'no'); notes.push(okUse ? `${f.use} 가능` : `${f.use}는 안내된 용도에 없음`); }
    if (f.slot) {
      if (!sp.slots) { worse('maybe'); notes.push('이용 시간 문의 필요'); }
      else { const okS = sp.slots.includes(f.slot); worse(okS ? 'ok' : 'no'); notes.push(okS ? `${f.slot} 운영` : `${sp.slots.join('·')}만 운영`); }
    }
    return { st, notes };
  }
  const filtering = () => !!(state.f.people || state.f.use || state.f.slot);
  const ST = { ok: '맞음', maybe: '문의 필요', no: '맞지 않음' };
  function applyMatch() {
    const on = filtering();
    const cnt = root.querySelector('.ex-count'), rb = root.querySelector('[data-f="reset"]');
    if (rb) rb.disabled = !on;
    const count = Object.values(state.f).filter(Boolean).length;
    root.querySelector('.ex-n').textContent = count || '';
    root.querySelector('.ex-findtoggle').setAttribute('aria-label', '모임 조건으로 찾기' + (count ? ', ' + count + '개 선택됨' : ''));
    if (cnt) {
      const all = ORDER.map(k => matchOf(k).st);
      const ok = all.filter(x => x === 'ok').length, mb = all.filter(x => x === 'maybe').length;
      cnt.textContent = on ? (ok ? `맞는 공간 ${ok}곳` : '맞는 공간 없음') + (mb ? ` · 문의 필요 ${mb}곳` : '') : '';
    }
    ORDER.forEach(k => root.querySelector(`[data-dot="${k}"]`)?.setAttribute('data-match', on ? matchOf(k).st : ''));
    const rows = document.querySelectorAll('#spacerental .cmp tr');
    ORDER.forEach((k, i) => {
      const m = on ? matchOf(k).st : '';
      rows.forEach(tr => { const c = tr.children[i + 1]; if (!c) return; c.classList.toggle('hl-ok', m === 'ok'); c.classList.toggle('hl-maybe', m === 'maybe'); c.classList.toggle('hl-no', m === 'no'); });
    });
  }
  // ---------- 사진 ----------
  function photosFor(place) {
    const set = PHOTOS[place];
    const key = place === 'spaceon' ? (state.lit ? 'night' : 'day') :
      state.lit && state.season !== 'snow' ? 'night' : state.season;
    const photos=set[key].map(([src,cap]) => ['images/' + src + '.jpg', cap]);
    if (place==='forest' && chosen[place]>=6) {
      const fir=chosen[place]===6;
      const reference=fir
        ? (key==='snow' ? ['about-wide-forest','진입로와 구상나무 열'] : ['forest-bldg-3','A동 맞은편 구상나무와 기와 경계'])
        : ({spring:['pf-fo-spring','돌배나무 꽃과 어린 구상나무'],snow:['pf-fo-winter','눈 덮인 돌배나무와 구상나무'],
            night:['pf-fo-n2','조명을 밝힌 돌배나무']}[key] || ['forest-apricot-plaza-05','돌배나무 광장']);
      const photo=['images/'+reference[0]+'.jpg',reference[1]];
      const match=photos.findIndex(([src])=>src===photo[0]);
      if (match>=0) photos.splice(match,1);
      photos.push(photo);
    }
    return photos;
  }

  // ---------- 공간별 카드 ----------
  // 카드마다 3D 자리와 정보가 따로 있고, 움직이는 3D(캔버스 하나)는 지금 카드에만 붙음. 옆 카드는 정지 화면.
  const viewport = root.querySelector('.ex-viewport'), track = root.querySelector('.ex-track');
  const slideOf = k => root.querySelector(`.ex-slide[data-slide="${k}"]`);
  const stageOf = k => slideOf(k).querySelector('.ex-stage');
  let stage = stageOf(state.place), compass = stage.querySelector('.ex-compass i');
  const views = {}, photoIdx = { s1941: 0, forest: 0, spaceon: 0 };

  function infoHTML(k) {
    const i = INFO[k];
    let h = `<div class="ex-kicker">${i.lo}</div><h3>${i.t}</h3>`;
    if (filtering()) { const m = matchOf(k); h += `<div class="ex-fit m-${m.st}"><b>${ST[m.st]}</b> ${m.notes.join(' · ')}</div>`; }
    h += `<p>${i.p}</p><div class="ex-body"><div class="ex-media">`;
    const ph = photosFor(k);
    if (ph && ph.length) {
      const idx = Math.min(photoIdx[k], ph.length - 1), [src, cap, notes] = ph[idx];
      // 보이지 않는 카드에도 같은 크기의 자리를 남기되 사진은 해당 장소를 열 때 요청한다.
      const source = k===state.place ? 'src' : 'data-src';
      const img=`<img ${source}="${src}" alt="${cap}" loading="lazy">`;
      let kind='실제 사진', media=img;

      h += `<figure class="ex-photo">${media}<figcaption>${kind} · ${cap}${notes||''}</figcaption></figure>`;
      if (ph.length > 1) h += `<div class="ex-thumbs">` + ph.map(([s2, c2], j) =>
        `<button type="button" data-ph="${j}" aria-label="${c2} 사진 보기"${j === idx ? ' aria-current="true"' : ''}><img ${source}="${s2}" alt="" loading="lazy" decoding="async"></button>`).join('') + `</div>`;
    }
    h += `</div><div class="ex-facts">`;
    if (i.rows) h += `<ul>${i.rows.map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join('')}</ul>`;
    if (k==='s1941' && chosen[k]>=4) h+='<div class="ex-origin">주변 지형은 항공사진과 <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Mapzen 표고 자료</a>를 참고한 근사 모델입니다. <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">자료 출처</a></div>';
    if (i.href) h += `<a class="ex-more" href="${i.href}">${i.t} 자세히 보기 →</a>`;
    return h + `</div></div>`;
  }
  function renderInfo() {
    ORDER.forEach(k => {
      const el = slideOf(k).querySelector('.ex-info');
      el.innerHTML = infoHTML(k);
      el.querySelectorAll('[data-ph]').forEach(b => b.addEventListener('click', () => { photoIdx[k] = Number(b.dataset.ph); renderInfo(); }));
    });
  }
  function syncButtons() {
    root.querySelectorAll('[data-time]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.time === state.preset)));
    root.querySelectorAll('[data-season]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.season === state.season)));
  }
  function updatePager() {
    const idx = ORDER.indexOf(state.place);
    root.querySelectorAll('[data-dot]').forEach(b => b.setAttribute('aria-current', String(b.dataset.dot === state.place)));
    ORDER.forEach(k => {
      const on = k === state.place, sl = slideOf(k);
      if (on) sl.querySelectorAll('.ex-info img[data-src]').forEach(img => {
        img.src=img.dataset.src;
        img.removeAttribute('data-src');
      });
      sl.classList.toggle('active', on); sl.setAttribute('aria-hidden', String(!on));
      sl.querySelector('.ex-card').inert = !on; // 옆 카드 안의 버튼은 누르거나 탭으로 가지 않게
    });
  }
  // 카드 위치: 첫 카드는 왼쪽, 마지막 카드는 오른쪽에 붙이고, 가운데 카드는 양옆 카드가 살짝 보이게
  let dragDX = 0;
  function trackX() {
    const idx = ORDER.indexOf(state.place), w = slideOf(ORDER[0]).offsetWidth;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0, cw = viewport.clientWidth;
    const off = idx === 0 ? 0 : idx === ORDER.length - 1 ? cw - w : (cw - w) / 2;
    return -idx * (w + gap) + off;
  }
  function placeTrack(animate) {
    track.style.transition = animate && !reduceMotion ? '' : 'none';
    track.style.transform = `translate3d(${trackX() + dragDX}px,0,0)`;
  }
  function viewFor(key, index = chosen[key]) {
    const area = fullOn ? fsEl : stageOf(key), aspect = area.clientWidth / area.clientHeight || 1.45;
    const [, pos, target, angle = 35, span] = VIEWS[key][index];
    const t = V(...target);
    // 세로 전체 화면에서는 도로 오른쪽의 울타리와 안내판까지 보이도록 시선을 안쪽으로 돌린다.
    if (key==='s1941' && index===6) t.lerp(V(-56,1,31.8),.77*(1-smooth(aspect,.42,.87)));
    const offset = V(...pos).sub(t);
    // 세로 화면에서 마당 밖으로 카메라를 빼지 않고 렌즈의 화각을 넓힌다.
    const ratio = span ? Math.min(1.55, Math.pow(1.25 / aspect, .72)) : Math.min(1.6, 1.27 / aspect);
    const fov = 2 * Math.atan(Math.tan(angle * Math.PI / 360) * Math.max(1, ratio)) * 180 / Math.PI;
    if (!span && aspect < .9) offset.multiplyScalar(Math.pow(.9 / aspect, .49));
    return { p: t.clone().add(offset), t, fov, span };
  }
  function applyLens(fov) {
    if (camera.fov === fov) return;
    camera.fov = fov; camera.updateProjectionMatrix();
  }
  function limitOrbit(key) {
    if (freeView && key===state.place) {
      const off=camera.position.clone().sub(controls.target);
      const distance=off.length(), phi=new THREE.Spherical().setFromVector3(off).phi;
      controls.minDistance=Math.min(.5,distance*.68);
      controls.maxDistance=Math.max(3.8,distance*1.8);
      controls.minAzimuthAngle=-Infinity; controls.maxAzimuthAngle=Infinity;
      controls.minPolarAngle=Math.min(.12,phi);
      const lift=.24-controls.target.y;
      const ground=THREE.MathUtils.clamp(lift/(lift>0 ? controls.minDistance : controls.maxDistance),-.25,.94);
      controls.maxPolarAngle=Math.max(phi,Math.acos(ground));
      return;
    }
    const windowSeat = key === 'spaceon' && chosen[key] === 2;
    const {p,t,span} = viewFor(key), radius = p.distanceTo(t), a = Math.atan2(p.x-t.x,p.z-t.z);
    controls.minDistance = span ? radius * (windowSeat ? .64 : .46) : 8;
    controls.maxDistance = span ? radius * (key === 'spaceon' ? 1.075 : 1.2) : radius * 1.8;
    controls.minAzimuthAngle = span ? a - span : -Infinity;
    controls.maxAzimuthAngle = span ? a + span : Infinity;
    controls.minPolarAngle = span ? Math.PI * (windowSeat ? .465 : .29) : .2;
    controls.maxPolarAngle = span ? Math.PI * .503 : Math.PI * .445;
    if (key==='forest' && chosen[key]===6) controls.maxPolarAngle=Math.max(controls.maxPolarAngle,Math.acos((p.y-t.y)/radius));
  }
  function updateViewButtons() {
    for (const b of document.querySelectorAll('.ex-views [data-view]')) {
      const key = b.closest('[data-slide]')?.dataset.slide || state.place;
      b.setAttribute('aria-pressed', String(!(freeView && key===state.place) && chosen[key] === Number(b.dataset.view)));
      const group=b.parentElement;
      if (b.getAttribute('aria-pressed')==='true' && group.scrollWidth>group.clientWidth)
        group.scrollLeft=b.offsetLeft-(group.clientWidth-b.offsetWidth)/2;
    }
  }
  function makeViews(el, key) {
    const group = document.createElement('div'); group.className = 'ex-views';
    group.setAttribute('role', 'group'); group.setAttribute('aria-label', INFO[key].t + ' 시점 선택');
    VIEWS[key].forEach(([name],i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.view = i; b.textContent = name;
      const compact = key==='forest' && {1:'데크',2:'자작숲',3:'마당',4:'숲 입구'}[i];
      if (compact) { b.dataset.compact=compact; b.setAttribute('aria-label',name); }
      b.addEventListener('click', () => flyTo(i)); group.appendChild(b);
    });
    el.querySelector('.ex-views')?.remove(); el.appendChild(group); updateViewButtons();
  }
  function flyTo(index) {
    stopJourney(); freeView=false;
    const key = state.place;
    chosen[key] = index; views[key] = null; updateViewButtons();
    photoIdx[key] = index; renderInfo();
    if (!liveKey) return;
    const to = viewFor(key);
    // 구면 좌표로 가장 짧은 방향을 택해 반대편으로 이동할 때도 바닥을 관통하지 않는다.
    const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const dest = new THREE.Spherical().setFromVector3(to.p.clone().sub(to.t)), delta = dest.theta - from.theta;
    dest.theta = from.theta + Math.atan2(Math.sin(delta), Math.cos(delta));
    tween = { from, dest, ft: controls.target.clone(), tt: to.t, startLens: camera.fov, endLens: to.fov,
      t0: performance.now(), dur: reduceMotion ? 1 : 850 };
    root.querySelectorAll('.ex-hint').forEach(h => h.classList.add('hide'));
    kick();
  }
  function setPose(v) {
    camera.position.copy(v.p); controls.target.copy(v.t); applyLens(v.fov);
    limitOrbit(state.place); controls.update();
  }
  // 이용자가 직접 시작한 산책과 더블클릭으로 고른 지점은 저장된 사진 시점과 구분한다.
  let journey = null, freeView = false;
  const journeyLabels = {s1941:'고양이 따라가기',forest:'자작나무 길 산책',spaceon:'중정 산책'};
  function syncJourneyButton() {
    const active = !!journey && !journey.focus;
    for (const btn of document.querySelectorAll('.ex-walk')) {
      const k = btn.closest('[data-slide]')?.dataset.slide || state.place;
      const on = active && k===state.place;
      const text = on ? (k==='s1941' ? '따라가기 중지' : '산책 중지') : journeyLabels[k];
      btn.setAttribute('aria-pressed',String(on));
      btn.setAttribute('aria-label',text);
      const label = btn.querySelector('span');
      if (label) label.textContent=text;
    }
  }
  function stopJourney() {
    if (!journey) return;
    const cat = journey.cat;
    journey = null;
    if (cat && reduceMotion) {
      cat.state='sit'; cat.t=0; cat.dur=Infinity;cat.pose.sit=1;cat.pose.step=0;
      updateCats(.2,0);
    }
    // 중지한 위치를 그대로 회전의 시작점으로 쓴다.
    limitOrbit(state.place);
    syncJourneyButton(); updateViewButtons(); kick();
  }
  function journeyPath(key) {
    // 평창은 흙길의 직선 위에서 지면 높이만 따르고, 시선도 같은 축에 둔다.
    const forest = key==='forest';
    const origin = forest ? V(-12.1,0,1.6) : V(PLOTS.spaceon-2,0,-4);
    const path = knots => new THREE.CatmullRomCurve3(knots.map(q =>
      V(...q).applyAxisAngle(UP,forest?-.37:2.13).add(origin)));
    const eye = path(forest ? [8.2,5.5,4,2,0,-1.5,-5,-10,-15,-19,-22.05].map(u =>
      [u,1.71+forestGrade(u,birchLane),birchLane]) : [
      [-8.05,1.73,2.09],[-5.5,1.68,2.12],[-2.12,1.7,3.33],[.07,1.67,2.12],
      [.32,1.69,-.66],[-1.17,1.7,-2.33],[-4.26,1.73,-1.64]
    ]);
    const gaze = path(forest ? [
      [-8,1.15,birchLane],[-9,1.07,birchLane],[-12,1.08,birchLane],
      [-15,1.17,birchLane],[-19,1.44,birchLane],[-24,2.93,birchLane],[-28.1,1.38,birchLane]
    ] : [
      [2.62,1.59,.94],[2.62,1.51,-.24],[3.42,1.39,.77],[3.55,1.2,.69],
      [1.67,1.71,-4.62],[-4.59,1.77,-4.32],[-8.44,1.63,2.19]
    ]);
    return {eye,gaze};
  }
  function journeyStart(focus = null) {
    if (!liveKey || liveKey!==state.place) return;
    stopJourney(); tween=null;
    const key=state.place, catTour=!focus && key==='s1941';
    // 기존 회전 관성을 버리고 출발 카메라는 보존한다.
    const start = {p:camera.position.clone(), t:controls.target.clone(), fov:camera.fov, q:camera.quaternion.clone()};
    const damping = controls.enableDamping;
    controls.enableDamping=false; controls.update(); controls.enableDamping=damping;
    const intro = reduceMotion ? 0 : (focus ? .58 : 1.55);
    journey = {key, start, elapsed:0, intro, focus,
      duration:intro+(focus ? 0 : catTour ? 24 : key==='forest' ? 23 : 18)};
    freeView=true;
    if (catTour) {
      // 중앙 통로에 가까운 고양이를 택하고 실제 걸음과 휴식 동작을 따라간다.
      const cost = c => Math.hypot(c.x+3.7,c.z+12.6)+(c.state==='walk'?0:1.6);
      const cat=cats.filter(c=>!c.perch).sort((a,b)=>cost(a)-cost(b))[0];
      if (cat.state==='run') cat.state='walk';
      if (cat.state!=='walk') { cat.t=0; catGo(cat,false); }
      journey.cat=cat;
      journey.center=cat.root.getWorldPosition(new THREE.Vector3());
    } else if (!focus) journey.path=journeyPath(key);
    if (!focus) {
      photoIdx[key] = key==='forest' ? 2 : 1;
      renderInfo();
    }
    syncJourneyButton(); updateViewButtons();
    document.querySelectorAll('.ex-hint,.ex-fs-hint').forEach(h=>h.classList.add('hide'));
    stepJourney(0,performance.now()); kick();
  }
  function stepJourney(dt, now) {
    const j = journey;
    if (!j) return;
    const delta=dt>0 ? Math.min(.18,Math.max(dt,(now-(j.last ?? now))/1000)) : 0;
    j.last=now;
    j.elapsed=Math.min(j.duration,j.elapsed+delta);
    const entry = j.intro ? ease(j.elapsed/j.intro) : 1;
    const u = THREE.MathUtils.clamp((j.elapsed-j.intro)/(j.duration-j.intro || 1),0,1);
    let p,t,fov;
    if (j.focus) {
      ({p,t,fov}=j.focus);
    } else {
      if (j.cat) {
        const c = j.cat;
        if (!j.settled && u>.27 && c.y===footHeight(c.x,c.z) && (c.z<-9.6 || c.z>-8)) {
          j.settled=true;c.state='sit';c.t=0;c.dur=4.2;
        }
        if (c.state!=='walk' && c.state!=='run' && c.t>3.65) { c.t=0; catGo(c,false); }
        const body = c.root.getWorldPosition(new THREE.Vector3());
        j.center.lerp(body,1-Math.exp(-delta*6));
        t = body.clone().add(V(0,.39,0));
        // 계단과 가구 사이로 지나갈 때 시선이 휘둘리지 않도록 카메라는 마당 방향을 유지한다.
        const side=.52+.51*ease(c.pose.sit);
        p = j.center.clone().add(V(side,1.34-.46*ease(c.pose.sit),1.84-.59*ease(c.pose.sit)));
        // 석등 뒤를 지나갈 때 렌즈가 돌 지붕에 닿기 전에 거리를 좁힌다.
        const stone = ease(1-Math.abs(j.center.x-PLOTS.s1941+4.35)/1.83) * ease(1-Math.abs(j.center.z+18.5)/1.68);
        p.z-=1.12*stone;
        p.y+=.36*stone;
      } else {
        const k = .76*u+.24*ease(u);
        p = j.path.eye.getPointAt(k);
        const look = j.path.gaze.getPoint(k);
        if (state.season==='snow') p.y+=.08;
        t = p.clone().add(look.sub(p).setLength(1.63));
      }
      const angle = j.cat ? 48 : j.key==='forest' ? 63 : 66;
      fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(angle/2))*
        THREE.MathUtils.clamp(Math.pow(1.22/camera.aspect,.6),1,1.48)));
    }
    // 180도에 가까운 전환에서도 바라보는 방향이 갑자기 뒤집히지 않게 보간한다.
    camera.position.lerpVectors(j.start.p,p,entry);
    if (entry<1) {
      const orientation = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p,t,UP));
      camera.quaternion.slerpQuaternions(j.start.q,orientation,entry);
      const distance=THREE.MathUtils.lerp(j.start.p.distanceTo(j.start.t),p.distanceTo(t),entry);
      controls.target.set(0,0,-distance).applyQuaternion(camera.quaternion).add(camera.position);
    } else {
      controls.target.copy(t); camera.lookAt(t);
    }
    applyLens(THREE.MathUtils.lerp(j.start.fov,fov,entry));
    if (j.elapsed>=j.duration) stopJourney();
  }
  function setupJourney() {
    syncJourneyButton();
    document.addEventListener('click',e=>{
      const button=e.target.closest('.ex-walk');
      if (!button || (!root.contains(button) && !fsEl?.contains(button))) return;
      if (journey && !journey.focus) stopJourney();
      else journeyStart();
    });
    document.addEventListener('keydown',e=>{
      if (!journey || !visible) return;
      if (e.key==='Escape' || e.key==='ArrowUp' || e.key==='ArrowDown') stopJourney();
    },true);
    const canvas = renderer.domElement, ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
    function approach(e) {
      if (!liveKey || liveKey!==state.place || (coarse && !fullOn)) return;
      const rect=canvas.getBoundingClientRect();
      pointer.set((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height);
      ray.setFromCamera(pointer,camera);
      const plot = R.plots.find(g=>g.userData.place===liveKey);
      // 투명한 그림자, 잎 무리, 장식 조명은 건너뛰어 실제 바닥과 건물 표면에 초점을 둔다.
      const candidates=[];
      plot.traverseVisible(m=>{
        if (!m.isMesh) return;
        const mat=m.material;
        if (!Array.isArray(mat) && (!mat.visible || mat.name==='leaf' || mat.transparent || mat.name==='trunk')) return;
        candidates.push(m);
      });
      const hit=ray.intersectObjects(candidates,false).find(h=>h.distance>.65 && h.point.y>-.05);
      if (!hit) return;
      e.preventDefault();
      const t=hit.point.clone(), back=camera.position.clone().sub(t);
      back.setLength(Math.min(hit.distance*.72,Math.max(1.32,hit.distance*.41)));
      const p=t.clone().add(back); p.y=Math.max(.82,p.y);
      journeyStart({p,t,fov:camera.fov});
    }
    let down=null, tap=null, lastTouch=-Infinity;
    canvas.addEventListener('pointerdown',e=>{
      if (!fullOn || e.pointerType!=='touch') return;
      if (e.isPrimary) down=e;
      else down=tap=null;
    });
    canvas.addEventListener('pointercancel',()=>{ down=tap=null; });
    canvas.addEventListener('pointerup',e=>{
      if (!down || e.pointerId!==down.pointerId) return;
      const distance = p=> Math.hypot(e.clientX-p.clientX,e.clientY-p.clientY);
      const quick = e.timeStamp-down.timeStamp<300 && distance(down)<9;
      down=null;
      if (!quick) { tap=null; return; }
      if (tap && e.timeStamp-tap.timeStamp<360 && distance(tap)<25) {
        tap=null; lastTouch=e.timeStamp; approach(e);
      } else tap=e;
    });
    canvas.addEventListener('dblclick',e=>{
      if (e.button===0 && e.timeStamp-lastTouch>500) approach(e);
    });
  }

  function drawScene(now=performance.now()) {

    updateFoliage(camera,reduceMotion?0:now*.001);
    renderer.render(scene,camera);
  }
  // 정지 화면: 그 공간만 보이게 그린 뒤 캔버스를 이미지로
  function grab() { drawScene(); return renderer.domElement.toDataURL('image/webp', 0.85); }
  function setShot(k, url) { const img = stageOf(k).querySelector('.ex-shot'); if (img && url && url.length > 64) img.src = url; }
  let moveTimer = 0, liveKey = null;
  function select(k) {
    if (k === state.place || !renderer || fullOn) return;
    if (freeView) {
      stopJourney(); freeView=false;
      if (liveKey) setPose(viewFor(liveKey));
      updateViewButtons();
    }
    if (tween?.dest && liveKey) setPose(viewFor(liveKey));
    tween = null;
    // 지금 움직이던 카드는 시점을 기억하고 마지막 화면을 정지 화면으로 남김
    if (liveKey) {
      views[liveKey] = { p: camera.position.clone(), t: controls.target.clone() };
      setShot(liveKey, grab()); stage.classList.remove('live'); liveKey = null;
    }
    state.place = k; updatePager(); placeTrack(true);
    clearTimeout(moveTimer); moveTimer = setTimeout(() => attach(k), reduceMotion ? 0 : 180);
  }
  function attach(k) {
    stage = stageOf(k); stage.insertBefore(renderer.domElement, stage.firstChild);
    compass = stage.querySelector('.ex-compass i');
    stage.appendChild(walkButton); syncJourneyButton();
    lastT=0;
    R.plots.forEach(g => { g.visible = g.userData.place === k; });
    setPose(views[k] ? { ...views[k], fov: viewFor(k).fov } : viewFor(k));
    const wasLit=state.lit;
    if (state.preset) state.hour=presetHour(state.preset);
    applyTime(0); if (wasLit!==state.lit) renderInfo();
    resize(); controls.update(); renderer.shadowMap.needsUpdate = true; drawScene();
    stage.classList.add('live'); liveKey = k; kick();
  }
  function go(step) {
    const i = ORDER.indexOf(state.place) + step;
    if (i >= 0 && i < ORDER.length) select(ORDER[i]);
  }
  function resetView() { flyTo(0); }

  // ---------- 휴대폰: 전체 화면 3D ----------
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  let fsEl = null, fullOn = false, fsY = 0;
  function setupFull() {
    fsEl = document.createElement('div'); fsEl.className = 'ex-fs'; fsEl.hidden = true;
    fsEl.innerHTML = '<div class="ex-fs-bar"><b class="ex-fs-name"></b><span><button type="button" class="ex-fs-reset">처음 보기</button><button type="button" class="ex-fs-close" aria-label="3D 닫기">닫기</button></span></div>'
      + '<div class="ex-fs-hint">한 손가락으로 돌려 보기 · 두 손가락으로 확대</div>';
    document.body.appendChild(fsEl);
    fsEl.querySelector('.ex-fs-close').addEventListener('click', () => { if (history.state && history.state.exfs) history.back(); else closeFull(); });
    fsEl.querySelector('.ex-fs-reset').addEventListener('click', resetView);
    window.addEventListener('popstate', () => { if (fullOn) closeFull(); });
    root.querySelectorAll('.ex-expand').forEach(b=>b.addEventListener('click',openFull));
    document.addEventListener('keydown',e=>{
      if (e.key==='Escape' && fullOn) {e.preventDefault(); fsEl.querySelector('.ex-fs-close').click();}
    });
    if (!coarse) {
      fsEl.querySelector('.ex-fs-hint').textContent='끌어서 회전 · 더블클릭으로 다가가기';
      return;
    }
    // 카드 안 3D를 짧게 누르면 열림 (끌거나 넘긴 경우는 제외)
    let t0 = null;
    renderer.domElement.addEventListener('pointerdown', e => { if (!fullOn && e.isPrimary) t0 = { x: e.clientX, y: e.clientY, t: e.timeStamp }; });
    renderer.domElement.addEventListener('pointerup', e => {
      if (!t0 || fullOn) return;
      const moved = Math.hypot(e.clientX - t0.x, e.clientY - t0.y), quick = e.timeStamp - t0.t < 450; t0 = null;
      if (moved < 10 && quick) openFull();
    });
    renderer.domElement.addEventListener('pointercancel', () => { t0 = null; });
  }
  function openFull() {
    if (fullOn || !renderer || !liveKey) return;
    tween = null; fullOn = true; fsEl.hidden = false; fsY = scrollY;
    fsEl.append(walkButton,player);

    makeViews(fsEl, state.place);
    fsEl.querySelector('.ex-fs-name').textContent = INFO[state.place].t;
    fsEl.insertBefore(renderer.domElement, fsEl.firstChild);
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    renderer.domElement.style.touchAction = 'none';
    document.documentElement.classList.add('ex-fs-open');
    try { history.pushState({ exfs: 1 }, ''); } catch (_) {}
    resize();
    if (!freeView) setPose(viewFor(state.place));
    fsEl.querySelector('.ex-fs-hint').classList.remove('hide');
    kick();
  }
  function closeFull() {
    if (!fullOn) return;
    fullOn = false; fsEl.hidden = true;
    clock.before(player); stage.appendChild(walkButton);

    stage.insertBefore(renderer.domElement, stage.firstChild);
    controls.touches = { ONE: null, TWO: null };
    renderer.domElement.style.touchAction = coarse ? 'pan-y' : 'none';
    document.documentElement.classList.remove('ex-fs-open');
    const back = () => window.scrollTo({ top: fsY, behavior: 'instant' });
    back(); requestAnimationFrame(back); setTimeout(back, 60);
    tween = null; resize(); if (!freeView) setPose(viewFor(state.place)); kick();
  }

  // ---------- 초기화 ----------
  // 생성 순서와 난수 상태를 유지하면서 장소 사이에 입력·화면 갱신 기회를 준다.
  const yieldToPage = () => window.scheduler?.yield ? window.scheduler.yield() : new Promise(resolve=>setTimeout(resolve,0));
  async function init() {
    photoIdx[state.place]=chosen[state.place];
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.45 : 1.8));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; renderer.localClippingEnabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
    stage.insertBefore(renderer.domElement, stage.firstChild);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    scene = new THREE.Scene(); scene.fog = new THREE.Fog('#eef0ea', 200, 420);
    makeSky();
    camera = new THREE.PerspectiveCamera(35, 1, .07, 510);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
    controls.minDistance = 8; controls.maxDistance = 340; controls.maxPolarAngle = Math.PI * 0.44; controls.minPolarAngle = 0.25;
    controls.addEventListener('change', kick);
    const hints = root.querySelectorAll('.ex-hint');
    // 카드에서는 탭으로 열고, 전체 화면에서는 한 손가락으로 회전하고 두 손가락으로 확대한다.
    if (coarse) {
      controls.touches = { ONE: null, TWO: null };          // 카드 안에서는 3D 조작 없음(페이지 스크롤·카드 넘기기와 겹치지 않게)
      renderer.domElement.style.touchAction = 'pan-y';
      hints.forEach(h => { h.textContent = '눌러서 크게 보기 · 옆으로 밀어 다음 공간'; });
    }
    setupFull();
    if (!window.matchMedia('(pointer: coarse)').matches) hints.forEach(h => { h.textContent = '끌어서 회전 · 더블클릭으로 다가가기'; });
    const hideHints = () => hints.forEach(h => h.classList.add('hide'));
    controls.addEventListener('start', () => {
      stopJourney();
      if (tween?.dest) setPose(viewFor(state.place));
      tween = null; hideHints();
      if (fullOn) fsEl.querySelector('.ex-fs-hint').classList.add('hide');
    });
    ORDER.forEach(k => makeViews(stageOf(k), k));
    hemi = new THREE.HemisphereLight('#e3ebef', '#8a8070', 1.0); scene.add(hemi);
    sun = new THREE.DirectionalLight('#fff5e6', 2.6); sun.castShadow = true;
    const small = window.innerWidth < 820;
    sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    sun.shadow.bias = -0.00012; sun.shadow.normalBias = .024; scene.add(sun); scene.add(sun.target);
    Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 115, far: 245 }); sun.shadow.camera.updateProjectionMatrix();
    const catcher = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.ShadowMaterial({ opacity: 0.12 }));
    catcher.rotation.x = -Math.PI / 2; catcher.position.y = -2.01; catcher.receiveShadow = true; scene.add(catcher);
    buildStudio1941();
    await yieldToPage();
    buildForest();
    await yieldToPage();
    buildSpaceOn();
    await yieldToPage();
    const suwon=R.plots.find(g=>g.userData.place==='s1941');
    suwonLandscape(suwon);
    await yieldToPage();
    R.plots.forEach(batchPlot); addFlurries();
    buildCats(R.plots.find(g => g.userData.place === 's1941'));
    setupPlayer(); setupJourney();
    applySeason(); applyTime(0); renderInfo(); syncButtons(); updatePager();
    resize(); placeTrack(false);
    await yieldToPage();
    attach(state.place);
    const ro = new ResizeObserver(() => { resize(); placeTrack(false); });
    if (fsEl) ro.observe(fsEl);
    ro.observe(viewport); ORDER.forEach(k => ro.observe(stageOf(k)));

    // 넘기기: 휴대폰은 카드 어디든 손가락으로, 컴퓨터는 3D 바깥(정보 쪽·옆 카드)을 마우스로 끌어 넘김. 3D 위 마우스 끌기는 돌리기
    let drag = null, justDragged = false;
    viewport.addEventListener('pointerdown', e => {
      const touch = e.pointerType === 'touch';
      if (touch && !e.isPrimary) { if (drag) { drag = null; dragDX = 0; placeTrack(true); } return; }
      if (!touch && (e.button !== 0 || e.target === renderer.domElement || e.target.closest('button, a, input, select'))) return;
      drag = { x: e.clientX, y: e.clientY, on: false, id: e.pointerId, touch, lx: e.clientX, lt: e.timeStamp, v: 0 };
    });
    viewport.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          drag.on = true; hideHints(); viewport.classList.add('dragging');
          if (!drag.touch) { try { viewport.setPointerCapture(e.pointerId); } catch (_) {} window.getSelection()?.removeAllRanges(); }
        } else { if (Math.abs(dy) > 10) drag = null; return; }
      }
      const dt = e.timeStamp - drag.lt; if (dt > 0) { drag.v = 0.7 * ((e.clientX - drag.lx) / dt) + 0.3 * drag.v; drag.lx = e.clientX; drag.lt = e.timeStamp; }
      const idx = ORDER.indexOf(state.place), edge = (idx === 0 && dx > 0) || (idx === ORDER.length - 1 && dx < 0);
      dragDX = edge ? dx * 0.3 : dx; placeTrack(false);
    });
    const endDrag = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const moved = drag.on, dx = dragDX, v = drag.v; drag = null; dragDX = 0;
      viewport.classList.remove('dragging');
      if (!moved) return;
      justDragged = true; setTimeout(() => { justDragged = false; }, 0);
      // 충분히 끌었거나, 짧아도 빠르게 튕기면 넘어감
      if (dx < -60 || (dx < -24 && v < -0.45)) go(1); else if (dx > 60 || (dx > 24 && v > 0.45)) go(-1);
      placeTrack(true);
    };
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('click', e => { if (justDragged) { e.preventDefault(); e.stopPropagation(); } }, true);
    track.addEventListener('dragstart', e => e.preventDefault()); // 사진이 끌려 나오지 않게

    // 휠: 좌우(트랙패드 두 손가락, Shift+휠)는 카드 넘기기. 세로는 3D 창이 화면 가운데에 있을 때만 확대·축소, 아니면 페이지 스크롤.
    let wheelAcc = 0, wheelBusy = false, wheelQuiet = 0, edgeAcc = 0, passUntil = 0;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const headerH = () => document.querySelector('header')?.offsetHeight || 0;
    const centerOff = () => {
      const b = stage.getBoundingClientRect(), head = root.querySelector('.sec-head').getBoundingClientRect();
      const free = innerHeight - headerH();
      // Keep the active controls and most of the model together on short screens.
      return head.top - headerH() - Math.max(12, (free - (b.bottom - head.top)) / 2);
    };
    const centered = () => {
      const b = stage.getBoundingClientRect();
      return (b.top>=headerH() && b.bottom<=innerHeight+2) ||
        Math.abs(b.top + b.height / 2 - (headerH() + innerHeight) / 2) < Math.max(30, innerHeight * .105);
    };
    viewport.addEventListener('wheel', e => {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (dx) {
        e.preventDefault(); e.stopPropagation();
        clearTimeout(wheelQuiet); wheelQuiet = setTimeout(() => { wheelBusy = false; wheelAcc = 0; }, 240);
        if (wheelBusy) return; // 한 번 쓸면 한 장만
        wheelAcc += dx;
        if (Math.abs(wheelAcc) > 50) { go(wheelAcc > 0 ? 1 : -1); wheelBusy = true; wheelAcc = 0; }
        return;
      }
      if (e.ctrlKey || e.metaKey) return;                      // 트랙패드 핀치·Ctrl+휠은 언제나 확대·축소
      const now = performance.now();
      if (e.target !== renderer.domElement || !centered() || now < passUntil) {   // 페이지 스크롤
        e.stopPropagation(); if (now < passUntil) passUntil = now + 350; return;
      }
      // 3D 창이 가운데: 확대·축소. 끝까지 간 뒤 같은 방향으로 계속 굴려 임계점을 넘으면 페이지가 쭉 내려감(올라감)
      const dist = camera.position.distanceTo(controls.target), out = e.deltaY > 0;
      const atEdge = out ? dist >= controls.maxDistance * 0.985 : dist <= controls.minDistance * 1.015;
      if (atEdge) {
        e.preventDefault(); e.stopPropagation();
        edgeAcc += Math.abs(e.deltaY);
        if (edgeAcc > 260) { edgeAcc = 0; passUntil = now + 350; window.scrollBy({ top: (out ? 1 : -1) * innerHeight * 0.6, behavior: reduceMotion ? 'auto' : 'smooth' }); }
        return;
      }
      edgeAcc = 0; hideHints();
    }, { capture: true, passive: false });
    // 스크롤해서 3D 창에 가까워지면 화면 가운데로 맞춤(멀어지는 중이면 그대로 둠)
    // 직전에 멈춰 있던 위치(restY)와 비교해 3D 창 쪽으로 다가가는 중인지 판단
    let snapT = 0, restY = scrollY, autoScroll = false;
    window.addEventListener('scroll', () => {
      if (!finePointer || !visible || autoScroll) return;
      clearTimeout(snapT);
      snapT = setTimeout(() => {
        const off = centerOff(), before = off + (scrollY - restY); restY = scrollY;
        if (performance.now() < passUntil) return;
        if (Math.abs(off) > 4 && Math.abs(off) < innerHeight * 0.3 && Math.abs(off) < Math.abs(before) - 4) {
          autoScroll = true; window.scrollBy({ top: off, behavior: reduceMotion ? 'auto' : 'smooth' });
          setTimeout(() => { autoScroll = false; restY = scrollY; }, 800);
        }
      }, 150);
    }, { passive: true });
    root.querySelectorAll('[data-dot]').forEach(b => b.addEventListener('click', () => select(b.dataset.dot)));
    // 옆 카드를 누르면 그 카드로
    ORDER.forEach(k => slideOf(k).addEventListener('click', e => { if (k !== state.place) { e.preventDefault(); select(k); } }, true));
    root.querySelectorAll('.ex-reset').forEach(b => b.addEventListener('click', resetView));

    root.querySelectorAll('[data-time]').forEach(b => b.addEventListener('click', () => {
      setPlaying(false); state.preset = b.dataset.time; state.hour = presetHour(state.preset); applyTime(700); syncButtons(); renderInfo(); kick(); }));
    const summer = root.querySelector('[data-season=green]');
    const spring = document.createElement('button');
    spring.type = 'button'; spring.dataset.season = 'spring'; spring.setAttribute('aria-pressed',String(state.season==='spring'));
    if (summer.querySelector('svg')) spring.innerHTML = '<svg class="ex-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M9 7c-5-7 11-7 6 0 7-5 10 8 2 6 6 6-6 12-5 4-1 8-11 2-5-4C-1 15 2 2 9 7Z"/><circle cx="12" cy="11.5" r="2"/></svg>';
    spring.append('봄꽃'); summer.before(spring);
    root.querySelectorAll('[data-season]').forEach(b => b.addEventListener('click', () => {
      state.season = b.dataset.season; ORDER.forEach(k => { photoIdx[k] = chosen[k]; });
      if (state.preset) state.hour = presetHour(state.preset);
      applySeason(); applyTime(700); syncButtons(); renderInfo(); kick(); }));
    root.querySelectorAll('[data-f]').forEach(el => el.addEventListener(el.tagName === 'BUTTON' ? 'click' : 'change', () => {
      if (el.dataset.f === 'reset') { state.f = { people: '', use: '', slot: '' }; root.querySelectorAll('select[data-f]').forEach(x => { x.value = ''; }); }
      else state.f[el.dataset.f] = el.value;
      applyMatch(); renderInfo();
      if (filtering()) { const ok = ORDER.filter(k => matchOf(k).st === 'ok'); if (ok.length === 1 && state.place !== ok[0]) select(ok[0]); }
      kick(); }));
    // 키보드: ←/→ 다른 공간, ↑/↓ 기울기, +/- 확대·축소, Esc 처음 보기
    const sph = new THREE.Spherical(), off = new THREE.Vector3();
    const zoomBy = k => {
      stopJourney();
      if (tween?.dest) setPose(viewFor(state.place));
      off.copy(camera.position).sub(controls.target);
      const len = THREE.MathUtils.clamp(off.length() * k, controls.minDistance, controls.maxDistance);
      tween = { fp: camera.position.clone(), ft: controls.target.clone(), tp: controls.target.clone().add(off.setLength(len)), tt: controls.target.clone(),
        t0: performance.now(), dur: reduceMotion ? 1 : 320 };
      hideHints(); kick();
    };
    root.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => zoomBy(b.dataset.zoom === 'in' ? 0.8 : 1.25)));
    viewport.addEventListener('keydown', e => {
      if (e.target !== viewport) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go(e.key === 'ArrowLeft' ? -1 : 1); return; }
      if (e.key === 'Escape' || e.key === '0') { e.preventDefault(); resetView(); return; }
      off.copy(camera.position).sub(controls.target); sph.setFromVector3(off);
      if (e.key === 'ArrowUp') sph.phi = Math.max(controls.minPolarAngle, sph.phi - 0.1);
      else if (e.key === 'ArrowDown') sph.phi = Math.min(controls.maxPolarAngle, sph.phi + 0.1);
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomBy(0.8); return; }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomBy(1.25); return; }
      else return;
      e.preventDefault(); off.setFromSpherical(sph); camera.position.copy(controls.target).add(off);
      hideHints(); kick();
    });
    const lightButton = root.querySelector('.ex-clock'), findButton = root.querySelector('.ex-findtoggle');
    const panels = [[lightButton, 'light-open'], [findButton, 'find-open']];
    function openPanel(button) {
      for (const [toggle, name] of panels) {
        const on = toggle === button;
        root.classList.toggle(name, on);
        toggle.setAttribute('aria-expanded', String(on));
      }
    }
    for (const [toggle, name] of panels) {
      toggle.addEventListener('click', () => openPanel(root.classList.contains(name) ? null : toggle));
    }
    root.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || viewport.contains(e.target)) return;
      const active = panels.find(([, name]) => root.classList.contains(name));
      if (active) { e.preventDefault(); openPanel(null); active[0].focus(); }
    });
    applyMatch();
    root.classList.add('ready');
  }
  function resize() {
    const box = fullOn ? fsEl : stage;
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    // 크기가 같은 캔버스를 다시 설정하면 그리기 버퍼가 초기화된다.
    const canvas=renderer.domElement, ratio=renderer.getPixelRatio();
    if (canvas.width!==Math.floor(w*ratio) || canvas.height!==Math.floor(h*ratio)) renderer.setSize(w,h,false);
    camera.aspect=w/h; camera.updateProjectionMatrix();
    if (liveKey && !tween && !freeView) {
      const view = viewFor(liveKey);
      applyLens(view.fov);
      limitOrbit(liveKey);
    }
    kick();
  }
  // 화면에서 벗어나면 재생을 멈추고, 돌아올 때 경과 시간을 건너뛴다.
  let idle = 0, lastT = 0, lastKick = 0, lastDraw = 0;
  const catsOn = () => visible && (!reduceMotion || journey?.cat) && liveKey === 's1941' && cats.length > 0;
  function kick() { idle = 0; lastKick = performance.now(); if (!raf && visible) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    if (!visible || document.hidden || !liveKey) {lastT=0; return;}
    const wind = !reduceMotion;
    if (!tween && !lightTween && now-lastKick>260 && now-lastDraw<(journey || playing ? 29 : 40)) {
      raf=requestAnimationFrame(frame); return;
    }
    lastDraw=now;
    const dt = Math.max(0,(now-(lastT||now))/1000); lastT=now;
    if (catsOn()) updateCats(Math.min(.1,dt), now/1000);
    if (journey) stepJourney(Math.min(dt,.18),now);
    if (tween) {
      const k = THREE.MathUtils.clamp((now - tween.t0) / tween.dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
      controls.target.lerpVectors(tween.ft, tween.tt, e);
      if (tween.dest) {
        const {from, dest, startLens, endLens} = tween;
        const mix = (a,b) => a + (b-a) * e;
        camera.position.setFromSphericalCoords(mix(from.radius,dest.radius),mix(from.phi,dest.phi),mix(from.theta,dest.theta)).add(controls.target);
        camera.lookAt(controls.target); applyLens(mix(startLens,endLens));
        if (k >= 1) limitOrbit(state.place);
      } else camera.position.lerpVectors(tween.fp, tween.tp, e);
      if (k >= 1) tween = null;
    }
    advanceTime(dt,now);
    if (!tween?.dest && !journey) controls.update();
    drawScene(now);
    if (compass) compass.style.transform = `rotate(${Math.atan2(camera.position.x-controls.target.x,camera.position.z-controls.target.z)}rad)`;
    if ((journey || playing || wind || tween || lightTween || catsOn() || ++idle<3) && !raf && visible) raf=requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange',()=>{lastT=0; if(!document.hidden && started) kick();});
  const page = root.closest('.page');
  const io = new IntersectionObserver(es => es.forEach(e => {
    visible = (fullOn || e.isIntersecting) && page.classList.contains('active');
    lastT=0;
    root.classList.toggle('in-view', visible);
    if (!visible) return;
    if (!started) {
      started=true;
      init().catch(err=>{
        console.warn('3D를 시작하지 못했습니다',err);
        root.classList.add('ex-fail');
        io.disconnect();
      });
    } else kick();
  }), { threshold: 0.05 });
  io.observe(viewport);
  document.addEventListener('pagechange', () => { if (!page.classList.contains('active')) visible = false; });
};
