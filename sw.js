// 半天学习工具 Service Worker
// 策略：缓存优先 + 后台更新；数据文件（JSON）与页面分离缓存
const CACHE_NAME = 'halfday-v8';
// 数据文件版本（与 app.html APP_VERSION 保持一致；改数据后两处同步升级）
const DATA_VERSION = 'v8';
const PRECACHE = [
  './app.html',
  './manifest.json',
  './icon.svg',
  './frontend-data/subjects-index.json',
  './frontend-data/math.json',
  './figures/geometry-preview.html'
];
// 几何 SVG 用 <img> 引用，不经过 fetch 事件，必须预缓存（28 张，四批）
const GEOMETRY_SVGS = [
  // 第 1 批（10 张）
  'axis-symmetry.svg', 'bar-chart.svg', 'circle-parts.svg', 'cuboid-net.svg',
  'fraction-pie.svg', 'number-line.svg', 'rectangle-perimeter-area.svg',
  'translation-rotation.svg', 'triangle-by-angle.svg', 'triangle-inequality.svg',
  // 第 2 批（10 张）
  'angle-basic.svg', 'line-basic.svg', 'decimal-basic.svg', 'fraction-add.svg',
  'line-chart.svg', 'cylinder-basic.svg', 'cone-basic.svg', 'three-view.svg',
  'polygon-area.svg', 'percent-basic.svg',
  // 第 4 批（8 张：位置方向/长度/分类/坐标/时间）
  'direction-basic.svg', 'position-relative.svg', 'ruler-cm-m.svg', 'line-segment.svg',
  'coordinate-grid.svg', 'quadrilateral-family.svg', 'shape-tangram.svg', 'clock-face.svg'
].map(f => './figures/geometry/' + f);
// 第 3 批：非数学学科配图（111 张，与 bank-src/gen-subject-svg.js 输出一一对应）
const SUBJECT_SVGS = [
  'air-composition.svg','alphabet.svg','animal-classification.svg','animal-senses.svg',
  'antonyms-synonyms.svg','article-order.svg','balance-training.svg','body-posture.svg',
  'brain-function.svg','brush-gripping.svg','buoyancy.svg','cell.svg',
  'color-wheel.svg','compass.svg','composition-triangle.svg','conductor-insulator.svg',
  'countries-landmarks.svg','daily-greetings.svg','day-night.svg','digestive-system.svg',
  'dissolution.svg','drowning-prevention.svg','earth-layers.svg','earth-revolution.svg',
  'earth-rotation.svg','energy-transform.svg','evaporation-condensation.svg','evolution.svg',
  'explanation-methods.svg','festivals.svg','first-aid-call.svg','float-sink-material.svg',
  'food-chain.svg','four-treasures.svg','freshwater.svg','future-tense.svg',
  'garbage-sorting.svg','hanzi-formation.svg','hanzi-order.svg','hanzi-strokes.svg',
  'hanzi-structure.svg','heart-lungs-cpr.svg','heat-transfer.svg','heredity-variation.svg',
  'idiotum-story.svg','ink-wash.svg','instrument-families.svg','jobs.svg',
  'letter-format.svg','life-cycle-animal.svg','light-reflection.svg','light-straight.svg',
  'magnet-poles.svg','material-classification.svg','microorganism.svg','mind-map.svg',
  'moon-phases.svg','moon-surface.svg','music-elements.svg','myopia.svg',
  'note-names.svg','notes-staff.svg','noun-plural.svg','numbers-ordinal.svg',
  'nutrition-balance.svg','object-classification.svg','object-float-sink.svg','ocean-resources.svg',
  'oviparous-viviparous.svg','paper-cutting.svg','past-tense.svg','perspective.svg',
  'photosynthesis.svg','plant-classification.svg','plant-life-cycle.svg','pollination.svg',
  'present-continuous.svg','printmaking.svg','pronouns.svg','radicals.svg',
  'rain-formation.svg','renewable-energy.svg','respiratory-system.svg','rhythm-symbols.svg',
  'rocks.svg','sculpture.svg','seasons-weather.svg','seed-dispersal.svg',
  'sense-organs.svg','sentence-types.svg','shadow-formation.svg','simple-circuit.svg',
  'simple-machines.svg','simple-present.svg','snow-formation.svg','soil-layers.svg',
  'solar-energy.svg','solar-system.svg','sound-vibration.svg','story-structure.svg',
  'structure-function.svg','sun-earth-moon-size.svg','there-be.svg','thermal-expansion.svg',
  'three-states.svg','tongue-twister.svg','volcano-earthquake.svg','vowel-sounds.svg',
  'warm-cool-colors.svg','weather-symbols.svg','wind-formation.svg',
  // 第 5 批：道法学科配图（33 张）
  'festival-spring.svg','festival-dragonboat.svg','festival-midautumn.svg','festival-qingming.svg',
  'festival-flag.svg','flag-national.svg','culture-heritage.svg','culture-poetry.svg',
  'rule-traffic.svg','rule-queue.svg','rule-law.svg','rule-rights.svg','rule-consumer.svg',
  'safety-earthquake.svg','safety-fire.svg','safety-stranger.svg','safety-phone.svg','safety-bully.svg','safety-health.svg',
  'civil-polite.svg','civil-help.svg','civil-labor.svg','civil-respect.svg',
  'campus-class.svg','campus-schoolbag.svg','campus-friend.svg','campus-honor.svg',
  'patriot-map.svg','patriot-landmark.svg','patriot-flagraise.svg',
  'eco-trash.svg','eco-water.svg','eco-green.svg',
  // 第 6 批：语文学科配图（16 张）
  'pinyin-shengmu.svg','pinyin-yunmu.svg','pinyin-zhengti.svg','pinyin-sifangge.svg',
  'hanzi-basic-strokes.svg','hanzi-bishun.svg','hanzi-xiangxing.svg','hanzi-huiyi.svg',
  'hanzi-xingsheng.svg','hanzi-structure.svg','hanzi-bushou.svg',
  'letter-format.svg','note-leave.svg','note-message.svg',
  'rhetoric-devices.svg','reading-strategy.svg',
  // 第 7 批：科学补充配图（20 张）
  'solar-system-structure.svg','earth-shape.svg','constellation.svg','sun-direction.svg',
  'shadow-length.svg','fossil-energy.svg','hydropower.svg','wind-energy.svg','new-energy.svg',
  'dissolution-speed.svg','animal-development.svg','plant-reproduction.svg','seed-dispersal2.svg',
  'microscope-cell.svg','land-sea.svg','rock-types.svg','conductor2.svg','transparency.svg',
  'thermal-conduction.svg','air-mass.svg'
].map(f => './figures/subject/' + f);
// 概念卡 SVG（gen-concept-svg.js 生成，1345 张，覆盖率兜底层）
const CONCEPT_SVGS = [
  'kp-348a1c82.svg','kp-1373dcfa.svg','kp-4ca75611.svg','kp-d6f23dd6.svg','kp-a363d092.svg','kp-4f36b0f2.svg','kp-43e3d26d.svg','kp-4ee49665.svg',
  'kp-dc3b0a26.svg','kp-0a951679.svg','kp-a6c483b2.svg','kp-0ceca676.svg','kp-d3696f80.svg','kp-edb1362c.svg','kp-0d0a163d.svg','kp-b38b85d5.svg',
  'kp-303a3ab7.svg','kp-3d6eebfd.svg','kp-a14bcd0c.svg','kp-beec851c.svg','kp-a34e856a.svg','kp-d87947b7.svg','kp-16df9195.svg','kp-90470a00.svg',
  'kp-c42e8be8.svg','kp-b03cb541.svg','kp-4912cdce.svg','kp-6f8ac5ff.svg','kp-98fa2f30.svg','kp-4c1da342.svg','kp-278fd51f.svg','kp-f02e9153.svg',
  'kp-16a0a9be.svg','kp-95923573.svg','kp-ba0a6814.svg','kp-39088564.svg','kp-a653254b.svg','kp-da61a797.svg','kp-aaa30cab.svg','kp-0a9e3f2a.svg',
  'kp-614d4deb.svg','kp-b7dd97e0.svg','kp-79d4b87a.svg','kp-b913b2ec.svg','kp-b1e639ac.svg','kp-985f3549.svg','kp-27d46996.svg','kp-775915fb.svg',
  'kp-8a30f75b.svg','kp-b9306a95.svg','kp-0eef9aef.svg','kp-82b08ae4.svg','kp-dae88659.svg','kp-51a68710.svg','kp-35e40669.svg','kp-ace120e2.svg',
  'kp-4e599d3b.svg','kp-22eb838c.svg','kp-c8f159db.svg','kp-b3baaf47.svg','kp-00e1f3ab.svg','kp-3aded998.svg','kp-bb832731.svg','kp-4f08e515.svg',
  'kp-5a6201e2.svg','kp-f3052ae2.svg','kp-350f7748.svg','kp-5bf9b675.svg','kp-b9bfada5.svg','kp-56c59e00.svg','kp-064090fb.svg','kp-e9072381.svg',
  'kp-a59d0406.svg','kp-f8e02b17.svg','kp-c67b3dd0.svg','kp-7aeb249f.svg','kp-2fa7aee2.svg','kp-a40cd6c1.svg','kp-3e434266.svg','kp-3220f046.svg',
  'kp-84899a7f.svg','kp-4bb201e4.svg','kp-bdcf2089.svg','kp-cacfd400.svg','kp-0fe3cfa1.svg','kp-deaecd1a.svg','kp-05b2afc7.svg','kp-584176b2.svg',
  'kp-91f4fff7.svg','kp-0eda442a.svg','kp-abda35ac.svg','kp-228de688.svg','kp-0b70dcd0.svg','kp-328bcb8c.svg','kp-efda29b4.svg','kp-56a2b1d3.svg',
  'kp-9d5e980a.svg','kp-1788182b.svg','kp-05730cc0.svg','kp-c78fdd3e.svg','kp-da86ae7e.svg','kp-c0c42000.svg','kp-c2d5517a.svg','kp-b614b95c.svg',
  'kp-7786b22b.svg','kp-a1970ffc.svg','kp-38325f88.svg','kp-a3661e18.svg','kp-39d40c39.svg','kp-d200e02a.svg','kp-b8c421b5.svg','kp-ddc843e0.svg',
  'kp-fb6d52a3.svg','kp-f44c352a.svg','kp-cf637643.svg','kp-2fd5fe30.svg','kp-9735625d.svg','kp-29a912df.svg','kp-8a97ee1f.svg','kp-ee87618f.svg',
  'kp-39d2c792.svg','kp-10dcc7b1.svg','kp-a290a7c4.svg','kp-725331f0.svg','kp-e28fbce2.svg','kp-6f0aadfa.svg','kp-c74a9d78.svg','kp-9fa070ec.svg',
  'kp-35b4b419.svg','kp-9ec4a82f.svg','kp-49da7e69.svg','kp-46dde416.svg','kp-b477ed99.svg','kp-f9ab1fd8.svg','kp-679d88c0.svg','kp-bc3482c2.svg',
  'kp-c0ec3d02.svg','kp-cdf5fbff.svg','kp-89c6d98d.svg','kp-1f08ac8f.svg','kp-cc5baf10.svg','kp-cfa89629.svg','kp-19ccefad.svg','kp-66bcd769.svg',
  'kp-9fee3d93.svg','kp-16336216.svg','kp-86f21ee4.svg','kp-f93572dc.svg','kp-6491a8f5.svg','kp-bf18b91a.svg','kp-565eb7c5.svg','kp-95e1fc5a.svg',
  'kp-3a9340a1.svg','kp-09c6425f.svg','kp-e4144bf0.svg','kp-1a8da023.svg','kp-6aa13391.svg','kp-773252fa.svg','kp-b57f3d0b.svg','kp-93d010fb.svg',
  'kp-c6ab6f70.svg','kp-f44d4b52.svg','kp-3e2e0b70.svg','kp-38f90dde.svg','kp-e9e59935.svg','kp-cb3f4a99.svg','kp-b1194e41.svg','kp-8d90ee87.svg',
  'kp-34eae11c.svg','kp-775f2327.svg','kp-c8473691.svg','kp-2d9eff8d.svg','kp-5ab72dde.svg','kp-163f5149.svg','kp-bb548ccc.svg','kp-6e488e53.svg',
  'kp-c5fd02a9.svg','kp-de205d05.svg','kp-0909b65d.svg','kp-9f1283d3.svg','kp-528b1e3d.svg','kp-9b751015.svg','kp-e0748a01.svg','kp-37d52006.svg',
  'kp-dcd33bca.svg','kp-6a22cf09.svg','kp-1644b6c7.svg','kp-eb88f238.svg','kp-93450c0b.svg','kp-18558863.svg','kp-ab698f43.svg','kp-0a15b8d4.svg',
  'kp-e10ca605.svg','kp-597a5c15.svg','kp-469fe28a.svg','kp-1fb52965.svg','kp-504b348b.svg','kp-7e66bc3a.svg','kp-c2ac7e08.svg','kp-7e069bd0.svg',
  'kp-c705f1d3.svg','kp-752b3580.svg','kp-07d6790c.svg','kp-b77a2350.svg','kp-3ec5092e.svg','kp-f65c185d.svg','kp-2b044759.svg','kp-f068f0da.svg',
  'kp-9eb01675.svg','kp-b63c72bc.svg','kp-a3cd2a26.svg','kp-5e19efb0.svg','kp-1dc044e3.svg','kp-f5e93934.svg','kp-00b5e505.svg','kp-f59d625c.svg',
  'kp-4053d231.svg','kp-b32a75ab.svg','kp-94f8d77b.svg','kp-dcd676fa.svg','kp-dd608458.svg','kp-8b9e0374.svg','kp-9c5c5cdb.svg','kp-12a4ffdd.svg',
  'kp-7a97cf1d.svg','kp-6130d548.svg','kp-a79bd11f.svg','kp-2209af62.svg','kp-bca7062a.svg','kp-55410623.svg','kp-634a7aa1.svg','kp-2ce343a9.svg',
  'kp-38919839.svg','kp-c54676f3.svg','kp-891a0ed3.svg','kp-766c4659.svg','kp-deab6adb.svg','kp-aefb1ddb.svg','kp-bfd0a8da.svg','kp-92d2b1ff.svg',
  'kp-0df1a29f.svg','kp-482f88c3.svg','kp-2723e685.svg','kp-6d63cf1c.svg','kp-7ad091ef.svg','kp-3bdc6859.svg','kp-f242671c.svg','kp-1b42f660.svg',
  'kp-ea63f7ee.svg','kp-69038fc8.svg','kp-5bdd49c6.svg','kp-40c4765d.svg','kp-e648b3a6.svg','kp-437e51bc.svg','kp-6eb61530.svg','kp-466bdb71.svg',
  'kp-50f5663c.svg','kp-32d87101.svg','kp-a3c39018.svg','kp-3cd4f10a.svg','kp-bf7f3a25.svg','kp-a43ff0d9.svg','kp-ff7143a5.svg','kp-ea43dc5f.svg',
  'kp-011a5885.svg','kp-40d38aec.svg','kp-6fb893ca.svg','kp-596719d0.svg','kp-3488e40e.svg','kp-3b0294a7.svg','kp-9880bb2c.svg','kp-b46539e9.svg',
  'kp-e9a4eba8.svg','kp-c398ce88.svg','kp-07b2cd6e.svg','kp-7223015a.svg','kp-0950dc13.svg','kp-3a9e570a.svg','kp-9f70fb69.svg','kp-ae878939.svg',
  'kp-8286b842.svg','kp-4c3b6e25.svg','kp-d04bf36e.svg','kp-c7ebfd4d.svg','kp-e38e516b.svg','kp-d7a4de69.svg','kp-56975666.svg','kp-21dbff51.svg',
  'kp-2f0f70ec.svg','kp-f1d77d62.svg','kp-92e2c62e.svg','kp-b7f77481.svg','kp-23a616f7.svg','kp-9f2c92dc.svg','kp-a59e5720.svg','kp-3446abfd.svg',
  'kp-b899116e.svg','kp-f1824eab.svg','kp-8328e952.svg','kp-09737268.svg','kp-d2bed7f0.svg','kp-4012b679.svg','kp-1e8a5804.svg','kp-918217f4.svg',
  'kp-b91515f4.svg','kp-e1cb6a3f.svg','kp-c3363979.svg','kp-9dbf4938.svg','kp-552b47e9.svg','kp-fe56c791.svg','kp-b828f59f.svg','kp-816f5468.svg',
  'kp-ffb4c8ab.svg','kp-28ca138d.svg','kp-072e25ef.svg','kp-ba64c0d0.svg','kp-f027ce10.svg','kp-94956160.svg','kp-a08429d7.svg','kp-fb604520.svg',
  'kp-bce63ca6.svg','kp-a1d3b43d.svg','kp-9ed37ba3.svg','kp-e0a6abc5.svg','kp-d30fb463.svg','kp-48b80b69.svg','kp-6d18dc8d.svg','kp-e8f28874.svg',
  'kp-6f0d4da9.svg','kp-c14ee5a8.svg','kp-7e2cadc6.svg','kp-12109abb.svg','kp-f3777b99.svg','kp-a5d65a7f.svg','kp-e301d4f3.svg','kp-df279219.svg',
  'kp-a356ef1e.svg','kp-9064cd17.svg','kp-bda85523.svg','kp-a01fcc5a.svg','kp-c127e9a7.svg','kp-6045325f.svg','kp-c8d4eda4.svg','kp-6bd12e48.svg',
  'kp-0045ca5c.svg','kp-acd2c7a0.svg','kp-a370a5e3.svg','kp-e580c928.svg','kp-69643e25.svg','kp-f9785100.svg','kp-182154f2.svg','kp-88f4ee40.svg',
  'kp-874267b4.svg','kp-d6cdc286.svg','kp-05e45cb0.svg','kp-02a1a3a9.svg','kp-7d85b998.svg','kp-fa26f7e5.svg','kp-5eee6d08.svg','kp-5071ba4d.svg',
  'kp-8db79d64.svg','kp-c2cb06c3.svg','kp-99bcaae9.svg','kp-dc5508a3.svg','kp-605da10f.svg','kp-242bac1f.svg','kp-0d276ac6.svg','kp-8106ffb4.svg',
  'kp-4c93712f.svg','kp-2bf148f5.svg','kp-0a43b38c.svg','kp-cb640411.svg','kp-edc363ae.svg','kp-ae260b6c.svg','kp-770e899b.svg','kp-5ff0abab.svg',
  'kp-fc5e6655.svg','kp-8ec0fe63.svg','kp-b6ed917a.svg','kp-596d46c5.svg','kp-dee5e6a7.svg','kp-ec332edd.svg','kp-c021ddcc.svg','kp-2749a916.svg',
  'kp-724dbd6e.svg','kp-b10d7f35.svg','kp-ef2a10a8.svg','kp-0623b555.svg','kp-204b3dd9.svg','kp-a6b61fa0.svg','kp-c0029d57.svg','kp-b02a2bf2.svg',
  'kp-02213f42.svg','kp-4ff7d4c1.svg','kp-0e8032df.svg','kp-6cc6608e.svg','kp-6a5021ba.svg','kp-56a18f32.svg','kp-2f8f0408.svg','kp-02dd9501.svg',
  'kp-2b02618c.svg','kp-89a3f90c.svg','kp-636dce38.svg','kp-ae237e37.svg','kp-5bfae787.svg','kp-5cacceb5.svg','kp-6040edc2.svg','kp-31a4855f.svg',
  'kp-0e5e4fb3.svg','kp-ede39ac0.svg','kp-2ac91988.svg','kp-b10beada.svg','kp-9681c7e4.svg','kp-60924177.svg','kp-5d0ec655.svg','kp-1ea13386.svg',
  'kp-94ebe98d.svg','kp-74dced17.svg','kp-831e6a9d.svg','kp-91994462.svg','kp-992f79e8.svg','kp-d5dded27.svg','kp-15be7f0f.svg','kp-18114638.svg',
  'kp-a4ce058d.svg','kp-431fc1ed.svg','kp-f46ce493.svg','kp-bbdc2e28.svg','kp-6821f379.svg','kp-b632ff5b.svg','kp-e7e4f012.svg','kp-aa29e804.svg',
  'kp-ea068372.svg','kp-2a7fa616.svg','kp-6baa0f97.svg','kp-d2afc9b4.svg','kp-ae684ac5.svg','kp-81ad1bba.svg','kp-86865c10.svg','kp-b7e69bb3.svg',
  'kp-f2b5f2b7.svg','kp-d0bfb1ba.svg','kp-e0253540.svg','kp-61ee1f46.svg','kp-a4f2cde6.svg','kp-41b96048.svg','kp-530fa543.svg','kp-b3cec1ac.svg',
  'kp-a0e3a4ec.svg','kp-9bc5c000.svg','kp-9898e2d5.svg','kp-2d5af5de.svg','kp-5c9c5fdc.svg','kp-586320a2.svg','kp-ca3f19a8.svg','kp-6cef407b.svg',
  'kp-70e68e8c.svg','kp-f14a3a95.svg','kp-513fd200.svg','kp-c9838515.svg','kp-56b958cf.svg','kp-718a3c90.svg','kp-f11e0b3a.svg','kp-fd45eb13.svg',
  'kp-43f684f2.svg','kp-025fceab.svg','kp-28fa2046.svg','kp-68e4531e.svg','kp-5707224d.svg','kp-599c5c5c.svg','kp-6a418148.svg','kp-308d5ff8.svg',
  'kp-2c034abb.svg','kp-7f1bc4dc.svg','kp-8f446809.svg','kp-58c8156b.svg','kp-671de58e.svg','kp-591284b9.svg','kp-ebdf5142.svg','kp-0a39233a.svg',
  'kp-dad7e878.svg','kp-ebe500a2.svg','kp-cb8bcbb3.svg','kp-bc170acb.svg','kp-1a591c75.svg','kp-0b8aabcc.svg','kp-706c64f2.svg','kp-1070f791.svg',
  'kp-c0cb30a2.svg','kp-69d3d62b.svg','kp-8d1f4f06.svg','kp-285b7e2a.svg','kp-32f3ab92.svg','kp-003b58e6.svg','kp-0c8016f0.svg','kp-15161f76.svg',
  'kp-32cca369.svg','kp-46842d21.svg','kp-86aebe7a.svg','kp-206cb9b3.svg','kp-a208635b.svg','kp-810b62d8.svg','kp-233d5c45.svg','kp-cb784134.svg',
  'kp-d8e7597e.svg','kp-41019b6f.svg','kp-c4721ac4.svg','kp-ef966352.svg','kp-dac73ea0.svg','kp-45291fda.svg','kp-9610611e.svg','kp-26382c49.svg',
  'kp-8fcb2fa4.svg','kp-6eca0002.svg','kp-e673449d.svg','kp-8d13432f.svg','kp-018f8d9d.svg','kp-f9ef00a9.svg','kp-463a8f75.svg','kp-d3b43fa8.svg',
  'kp-78f7e1df.svg','kp-7454d8ef.svg','kp-c31f48f8.svg','kp-d7bb6205.svg','kp-ce8c5886.svg','kp-8488e5ce.svg','kp-24fa66af.svg','kp-5a72d374.svg',
  'kp-37223ac5.svg','kp-496c9b11.svg','kp-fa548184.svg','kp-5207208b.svg','kp-520f9e6c.svg','kp-a907105c.svg','kp-82c0294e.svg','kp-bb71c4ff.svg',
  'kp-0af1c89c.svg','kp-723cfc94.svg','kp-5b0be72a.svg','kp-ede9bf6b.svg','kp-6be2b9a3.svg','kp-0b393c25.svg','kp-99d0dfe7.svg','kp-b52b2250.svg',
  'kp-d3cea8db.svg','kp-fc8b8611.svg','kp-e052d645.svg','kp-7353deb0.svg','kp-0bc981ed.svg','kp-2ce113ee.svg','kp-7c8e4703.svg','kp-7ad509fb.svg',
  'kp-5a85edd4.svg','kp-5235ccff.svg','kp-fe2460b0.svg','kp-367ac903.svg','kp-d1b4b6d6.svg','kp-4be0eb8d.svg','kp-eaf65e44.svg','kp-91a496a7.svg',
  'kp-1dce5daa.svg','kp-1b52354c.svg','kp-f2c7b82d.svg','kp-83c18e87.svg','kp-294702aa.svg','kp-e9452574.svg','kp-7999dbc9.svg','kp-a0fd2aa3.svg',
  'kp-7f7df7d7.svg','kp-c431edf5.svg','kp-1b428eae.svg','kp-07683c2d.svg','kp-ee5cb480.svg','kp-fed0e586.svg','kp-f84ba665.svg','kp-ad753dda.svg',
  'kp-79e4dc68.svg','kp-ca0f82ac.svg','kp-1f02f411.svg','kp-34942087.svg','kp-7535f46f.svg','kp-0d039025.svg','kp-d32b7666.svg','kp-6cc13279.svg',
  'kp-92a01124.svg','kp-09280ec9.svg','kp-26cd9cde.svg','kp-24f5b078.svg','kp-f888039d.svg','kp-40ffcb0b.svg','kp-52b2aa46.svg','kp-4c91cace.svg',
  'kp-62b5797d.svg','kp-40c4a978.svg','kp-8ce072f6.svg','kp-3859f1bc.svg','kp-1547b48d.svg','kp-7059a090.svg','kp-aea660bc.svg','kp-35fb4fc1.svg',
  'kp-97a81eda.svg','kp-5c03fca9.svg','kp-a6b3cb83.svg','kp-dfd681d9.svg','kp-065bd418.svg','kp-294212d9.svg','kp-fe3e4f5b.svg','kp-5e2872ce.svg',
  'kp-c22fc952.svg','kp-7e85b14c.svg','kp-a6ca7562.svg','kp-32fc4b5f.svg','kp-ae435415.svg','kp-d9ea4c09.svg','kp-3c4093fb.svg','kp-95a6d7c6.svg',
  'kp-04b4dd51.svg','kp-d9e7831b.svg','kp-ddc65686.svg','kp-60b3795b.svg','kp-283d5ee2.svg','kp-c81a7677.svg','kp-b75e101d.svg','kp-bd8fe9a0.svg',
  'kp-3b1e6cd5.svg','kp-4c97c0c9.svg','kp-424a3f33.svg','kp-043f0b65.svg','kp-541c93ed.svg','kp-b46a4641.svg','kp-56c47612.svg','kp-b6fcc631.svg',
  'kp-a10be546.svg','kp-634d311d.svg','kp-e01f367b.svg','kp-dc074d2b.svg','kp-de842a6c.svg','kp-1257a91b.svg','kp-20ccd038.svg','kp-881fe279.svg',
  'kp-1ab443a0.svg','kp-c62c0217.svg','kp-f175f728.svg','kp-17b87ccc.svg','kp-803d4fc5.svg','kp-fc3f8292.svg','kp-89341c05.svg','kp-1e622923.svg',
  'kp-71c1a19c.svg','kp-3ad212b4.svg','kp-23a5c68d.svg','kp-e58d8d8e.svg','kp-2fc0e4eb.svg','kp-a96687e0.svg','kp-dd942604.svg','kp-91d518a7.svg',
  'kp-2932f51a.svg','kp-66f733bf.svg','kp-40556d0c.svg','kp-f6801929.svg','kp-0883f45e.svg','kp-48b26dfb.svg','kp-78a67dd6.svg','kp-b395b47b.svg',
  'kp-84744d2c.svg','kp-5b7e1438.svg','kp-6d0d7819.svg','kp-335e20e2.svg','kp-b1fbab7e.svg','kp-1c61d758.svg','kp-cb53093a.svg','kp-67c92af9.svg',
  'kp-7eaa0b5a.svg','kp-ff191b65.svg','kp-209b13ca.svg','kp-7aeb6b68.svg','kp-2244228d.svg','kp-9e2d68f3.svg','kp-7593580d.svg','kp-c6153dee.svg',
  'kp-1857a088.svg','kp-0dfd13eb.svg','kp-1041d8da.svg','kp-cbf0bcaa.svg','kp-02c0a673.svg','kp-6f91d378.svg','kp-0826329d.svg','kp-a40a947f.svg',
  'kp-57224450.svg','kp-d98dd354.svg','kp-81c071b9.svg','kp-71b0071c.svg','kp-c290081b.svg','kp-ae1394c5.svg','kp-14305028.svg','kp-366790e7.svg',
  'kp-307fdc6e.svg','kp-9cdebb1a.svg','kp-42a98de9.svg','kp-b85bce64.svg','kp-e8ffcdcb.svg','kp-4231925a.svg','kp-61266e6a.svg','kp-85443ef0.svg',
  'kp-28ae8ca8.svg','kp-aa13abcb.svg','kp-47f3f597.svg','kp-fc69d23d.svg','kp-08ccf2bc.svg','kp-e6e7d3bc.svg','kp-ab70c3bb.svg','kp-6cd02499.svg',
  'kp-070ed895.svg','kp-975aa7eb.svg','kp-4a99534f.svg','kp-1616ce6e.svg','kp-c54a461f.svg','kp-6b0065c0.svg','kp-d63d41e9.svg','kp-c40dcd96.svg',
  'kp-00c6595f.svg','kp-8a33d8fd.svg','kp-8fcecf7f.svg','kp-9f030553.svg','kp-9a2a4d28.svg','kp-388d48af.svg','kp-62029e91.svg','kp-b14cef55.svg',
  'kp-013e3ec9.svg','kp-cd5230f3.svg','kp-b7f363a6.svg','kp-620d64f5.svg','kp-8956eb3d.svg','kp-e614f228.svg','kp-2671b730.svg','kp-353b21f9.svg',
  'kp-7f590466.svg','kp-b901e03b.svg','kp-2e5f02be.svg','kp-1826abdb.svg','kp-bd1692f4.svg','kp-78bec135.svg','kp-6bd479dc.svg','kp-103dd86a.svg',
  'kp-6cb5d326.svg','kp-66c32a61.svg','kp-77ee8ff6.svg','kp-cd28172e.svg','kp-a71a5dc8.svg','kp-e16b081e.svg','kp-1ea37fe3.svg','kp-e9b5d376.svg',
  'kp-a68661fb.svg','kp-c7f156fc.svg','kp-abacf754.svg','kp-b9573bc4.svg','kp-a3d8d345.svg','kp-8fe72df1.svg','kp-673b4ee9.svg','kp-ac814c90.svg',
  'kp-3a289424.svg','kp-94684c5f.svg','kp-14bbe4eb.svg','kp-83d7b8a4.svg','kp-2d9288e5.svg','kp-65ecd671.svg','kp-966405e6.svg','kp-11358f69.svg',
  'kp-36215be7.svg','kp-0b1bc1b3.svg','kp-7ec5de6d.svg','kp-bd184c09.svg','kp-f87a1492.svg','kp-dab176c4.svg','kp-a89f9c09.svg','kp-53b1606c.svg',
  'kp-573e0c1d.svg','kp-678f83d1.svg','kp-085fd68a.svg','kp-c4e4efd3.svg','kp-3331817d.svg','kp-4775e742.svg','kp-144dab9c.svg','kp-87694e74.svg',
  'kp-9db3b5fb.svg','kp-6a9a3ed8.svg','kp-a5c9646d.svg','kp-2a81c554.svg','kp-62fc3791.svg','kp-1d3838f1.svg','kp-d58279ec.svg','kp-e72c8472.svg',
  'kp-76f45a5c.svg','kp-dcbf55cd.svg','kp-04e39408.svg','kp-2bcd300e.svg','kp-9b230ac3.svg','kp-327f4028.svg','kp-db891517.svg','kp-87e98a11.svg',
  'kp-f31f3a55.svg','kp-86907184.svg','kp-40221a61.svg','kp-a801c878.svg','kp-46b3b024.svg','kp-3f96bcd5.svg','kp-7b7c01a0.svg','kp-9f4e3436.svg',
  'kp-2e824606.svg','kp-ebc77339.svg','kp-d1b9c70c.svg','kp-fdf110d0.svg','kp-03f38597.svg','kp-ffab571d.svg','kp-a1a10098.svg','kp-823bbf14.svg',
  'kp-e48fe6fd.svg','kp-2e81bbdd.svg','kp-e0dd5a29.svg','kp-77c5cbba.svg','kp-a6beb974.svg','kp-e0b6a143.svg','kp-54c4b6e3.svg','kp-c2ce3aa6.svg',
  'kp-8b1b51c7.svg','kp-2526211f.svg','kp-a1a91b72.svg','kp-ed23acb7.svg','kp-614b76be.svg','kp-6f54a0bb.svg','kp-4669e5bc.svg','kp-bbefc9d0.svg',
  'kp-6aa5772f.svg','kp-5fc62286.svg','kp-d535aeaf.svg','kp-1eb3e44a.svg','kp-8a8a3d37.svg','kp-38359f50.svg','kp-d7921436.svg','kp-e81b8454.svg',
  'kp-ad655af7.svg','kp-f621df87.svg','kp-34632b0b.svg','kp-c397017a.svg','kp-67b0ff54.svg','kp-3fc6fab1.svg','kp-3e8e7e24.svg','kp-55644d34.svg',
  'kp-65a6ced4.svg','kp-c198e937.svg','kp-dc1194d6.svg','kp-48a94d44.svg','kp-c632c84e.svg','kp-cd71bffe.svg','kp-5dfdf99f.svg','kp-cabddd1c.svg',
  'kp-9ea3d1d6.svg','kp-2aa96184.svg','kp-97900600.svg','kp-7ed267ac.svg','kp-e76542be.svg','kp-49ea8eeb.svg','kp-e3ed175f.svg','kp-7556bc77.svg',
  'kp-b72dea76.svg','kp-a0be94de.svg','kp-64ad0b26.svg','kp-b12c310a.svg','kp-c141ccd2.svg','kp-af9a816b.svg','kp-dc59ec78.svg','kp-817223ee.svg',
  'kp-87cc0a7d.svg','kp-f6151c68.svg','kp-5cd33280.svg','kp-7ec5fbdc.svg','kp-b456b507.svg','kp-030a4839.svg','kp-008e03d8.svg','kp-32c48764.svg',
  'kp-b8559bfa.svg','kp-0f681129.svg','kp-6816fac9.svg','kp-a683c381.svg','kp-97748268.svg','kp-ca06c0db.svg','kp-01ecf6eb.svg','kp-5604d1fb.svg',
  'kp-a40abbe4.svg','kp-2552b6b2.svg','kp-fbcb3419.svg','kp-36aaa52d.svg','kp-4b718a5a.svg','kp-54732fbc.svg','kp-a5109336.svg','kp-c69b3f74.svg',
  'kp-09554d10.svg','kp-60790ffa.svg','kp-556e3711.svg','kp-8388e840.svg','kp-e7308803.svg','kp-57c2a94e.svg','kp-d7650ece.svg','kp-81ae7aec.svg',
  'kp-b5b61ecd.svg','kp-a9058822.svg','kp-13b0b126.svg','kp-d50f15d7.svg','kp-b0fa819b.svg','kp-204299df.svg','kp-1d1aa323.svg','kp-06f3e266.svg',
  'kp-001b5548.svg','kp-41bebc0a.svg','kp-9b6396b5.svg','kp-ee8c0637.svg','kp-42a237ed.svg','kp-5efee688.svg','kp-c1fc1db7.svg','kp-055e8c26.svg',
  'kp-6e2e02cf.svg','kp-475fbd10.svg','kp-0b09400c.svg','kp-51319620.svg','kp-bd3e14d8.svg','kp-937a58c5.svg','kp-8b157665.svg','kp-b1c956bf.svg',
  'kp-cd5054d1.svg','kp-3974916b.svg','kp-646c6441.svg','kp-822e55d2.svg','kp-693a1347.svg','kp-0f245bb6.svg','kp-6da7ffa6.svg','kp-f992aa33.svg',
  'kp-fbe3904c.svg','kp-404e82d4.svg','kp-61836125.svg','kp-06e1b113.svg','kp-6c397420.svg','kp-d1d2fc94.svg','kp-5bf692e8.svg','kp-89cd4e95.svg',
  'kp-4372dd71.svg','kp-cec77798.svg','kp-7b10019d.svg','kp-f16df0f6.svg','kp-5e9e56d6.svg','kp-520ba97b.svg','kp-c42055f6.svg','kp-ba3de527.svg',
  'kp-c3a0b480.svg','kp-09e1256c.svg','kp-5182f821.svg','kp-1ff7f3cd.svg','kp-9e9ee32c.svg','kp-281de975.svg','kp-8541e8f7.svg','kp-1cfa6adb.svg',
  'kp-609f3764.svg','kp-413cc675.svg','kp-67ffccc4.svg','kp-8b070a98.svg','kp-df3b8810.svg','kp-47f6a434.svg','kp-668e135c.svg','kp-09916d4f.svg',
  'kp-530ebef7.svg','kp-d48e0b40.svg','kp-e4726524.svg','kp-2564b5ee.svg','kp-e88a4c54.svg','kp-eee0fc3e.svg','kp-57590b15.svg','kp-cb9565ce.svg',
  'kp-c7303a7e.svg','kp-11b1aa2e.svg','kp-fa14a240.svg','kp-3256142c.svg','kp-c9c7d636.svg','kp-d7c9de75.svg','kp-a30b40a0.svg','kp-2e5e989f.svg',
  'kp-b55e2641.svg','kp-aacb2114.svg','kp-22c8a6a7.svg','kp-ec8f7173.svg','kp-24e36801.svg','kp-a95dd3e1.svg','kp-3d3f2116.svg','kp-2e475859.svg',
  'kp-01842ede.svg','kp-c814b8e9.svg','kp-3abf30d2.svg','kp-147c84d3.svg','kp-4f6a069b.svg','kp-0146e6d0.svg','kp-cf477acf.svg','kp-7a1654ba.svg',
  'kp-626bc7bf.svg','kp-829fb504.svg','kp-e47d196f.svg','kp-ef56de5f.svg','kp-e28e6102.svg','kp-245c3c25.svg','kp-c3a39cd9.svg','kp-9e43e4c5.svg',
  'kp-cd4e8140.svg','kp-46918d2e.svg','kp-5cf8bbe8.svg','kp-47421820.svg','kp-4dc33ca5.svg','kp-7b8ff341.svg','kp-84251daa.svg','kp-82bab586.svg',
  'kp-6166d943.svg','kp-4c6f1f13.svg','kp-357bddd1.svg','kp-adb4c436.svg','kp-2ccaea37.svg','kp-88a41904.svg','kp-70256e08.svg','kp-79284925.svg',
  'kp-11c794b6.svg','kp-f0d61eea.svg','kp-042b1aa9.svg','kp-a4e14a6f.svg','kp-55a60205.svg','kp-788b9c33.svg','kp-7d6dc1f0.svg','kp-b9388f15.svg',
  'kp-ad3ef3ce.svg','kp-2d4caa70.svg','kp-341689dc.svg','kp-a167b3c3.svg','kp-ca3b9b31.svg','kp-79371b10.svg','kp-c2155a7d.svg','kp-a6240a8f.svg',
  'kp-a1f08394.svg','kp-54cd85d1.svg','kp-2d6ff0f1.svg','kp-41117875.svg','kp-fefe4393.svg','kp-37c55e5d.svg','kp-855fe2c9.svg','kp-66618aaa.svg',
  'kp-2453be68.svg','kp-2ca0e0b0.svg','kp-3a063e70.svg','kp-398da5c2.svg','kp-bce2bc87.svg','kp-dc13ffea.svg','kp-2d829621.svg','kp-3f7c8032.svg',
  'kp-40082ee6.svg','kp-4d0d321c.svg','kp-8f941893.svg','kp-2bb21e2a.svg','kp-42dd1c83.svg','kp-4e64f59e.svg','kp-02f002b5.svg','kp-0fadc807.svg',
  'kp-5b500a34.svg','kp-454d61f4.svg','kp-fd37abe0.svg','kp-40f034f1.svg','kp-767ec22e.svg','kp-011629eb.svg','kp-47b0916d.svg','kp-28d95851.svg',
  'kp-69094bed.svg','kp-556a3635.svg','kp-28183dc6.svg','kp-d3a80c3d.svg','kp-d8bbcaf6.svg','kp-79168898.svg','kp-1c5cf98a.svg','kp-5bf4e0ca.svg',
  'kp-51969f72.svg','kp-517e037a.svg','kp-2891b774.svg','kp-0ee2e9d6.svg','kp-1070ad17.svg','kp-627bd8c7.svg','kp-e3a55c5d.svg','kp-315f3e20.svg',
  'kp-06e84fe0.svg','kp-2d05f4c6.svg','kp-cc8e2229.svg','kp-dac2d5a6.svg','kp-27dea13a.svg','kp-fb8d8a3c.svg','kp-051cdeaf.svg','kp-bc424106.svg',
  'kp-99610eaa.svg','kp-2ee95c35.svg','kp-64c81edf.svg','kp-8f384ce8.svg','kp-2a3a8ae8.svg','kp-353453e7.svg','kp-cd2c7374.svg','kp-67d0d9d9.svg',
  'kp-ab16aa9e.svg','kp-2547881e.svg','kp-5c72488e.svg','kp-eac19474.svg','kp-a5d1519f.svg','kp-53ccc407.svg','kp-b7651c96.svg','kp-44b13e0f.svg',
  'kp-9b484405.svg','kp-9b52f9bb.svg','kp-e6d29c17.svg','kp-1c5170b0.svg','kp-a454096f.svg','kp-ba1122c0.svg','kp-17d00ce9.svg','kp-33e4bebc.svg',
  'kp-4f06235d.svg','kp-93c4c3cb.svg','kp-6395c432.svg','kp-28ccf78b.svg','kp-79d1e26b.svg','kp-a23c8401.svg','kp-9303cd1d.svg','kp-578e9c92.svg',
  'kp-c041cceb.svg','kp-33543e6f.svg','kp-30ea6a13.svg','kp-05fc6d4a.svg','kp-e2d141f9.svg','kp-641a41c5.svg','kp-7c390e8d.svg','kp-93f10884.svg',
  'kp-94cd4ee4.svg','kp-d12d02cb.svg','kp-8c46df0f.svg','kp-4615bb71.svg','kp-68b4cbad.svg','kp-01ac72a5.svg','kp-36bd98dd.svg','kp-fc5e6f35.svg',
  'kp-339a75d3.svg','kp-c035b7b5.svg','kp-e22dccbe.svg','kp-132597e2.svg','kp-90720080.svg','kp-1f8cf0d9.svg','kp-dab46810.svg','kp-95c38fb8.svg',
  'kp-304a401f.svg','kp-e8b2f500.svg','kp-4b66f65b.svg','kp-ae48f584.svg','kp-bc4d0868.svg','kp-68e50236.svg','kp-fcecc64d.svg','kp-0e94c4c6.svg',
  'kp-ee5f21f3.svg','kp-2e760b1d.svg','kp-7874cc9a.svg','kp-fa530c67.svg','kp-8166b979.svg','kp-5cded413.svg','kp-81ab007d.svg','kp-98e521e3.svg',
  'kp-beb0aabf.svg','kp-fb650cb4.svg','kp-0dd12769.svg','kp-bb4fa66b.svg','kp-1dcbf5d1.svg','kp-b113f83a.svg','kp-adc71c5b.svg','kp-3aefc1e4.svg',
  'kp-c40ebf17.svg','kp-d6976ef0.svg','kp-e44d7512.svg','kp-fe16499d.svg','kp-7cf3adf1.svg','kp-2d3680a1.svg','kp-67fd4fdc.svg','kp-eddfaabd.svg',
  'kp-577c8159.svg','kp-bf601a3b.svg','kp-025f75a4.svg','kp-106567d4.svg','kp-71c62cde.svg','kp-41779cb1.svg','kp-050125c7.svg','kp-2ae8baef.svg',
  'kp-3afa12d2.svg','kp-76d7d86c.svg','kp-8e72f950.svg','kp-b7427a03.svg','kp-ba25c597.svg','kp-419d358f.svg','kp-0ac6645c.svg','kp-efb0f624.svg',
  'kp-3defe715.svg','kp-0ae5fa37.svg','kp-1c160e48.svg','kp-3781b4fd.svg','kp-f6c07227.svg','kp-11e32bad.svg','kp-94dc352e.svg','kp-76105c15.svg',
  'kp-fef862cd.svg','kp-2e285453.svg','kp-b599979e.svg','kp-d741b0f2.svg','kp-45cb28cb.svg','kp-259c5d46.svg','kp-6c7fab41.svg','kp-ef8a713f.svg',
  'kp-4c8bd0af.svg','kp-15e77dbb.svg','kp-a5add3bf.svg','kp-85156ea2.svg','kp-a4e2af69.svg','kp-65d567c3.svg','kp-885c6f74.svg','kp-6ad03bc8.svg',
  'kp-5bb0811a.svg','kp-e25f2f79.svg','kp-403a0c51.svg','kp-e55ed63e.svg','kp-9c112204.svg','kp-69b98f28.svg','kp-f1cbc5df.svg','kp-8a3d48e5.svg',
  'kp-027deeb7.svg','kp-f80bbbbc.svg','kp-9f34a3b1.svg','kp-01795613.svg','kp-d4177b54.svg','kp-478590af.svg','kp-3987f69d.svg','kp-5a70f16c.svg',
  'kp-86a2251c.svg','kp-fce7773f.svg','kp-a2dc623e.svg','kp-33e3c0d2.svg','kp-6aa8f737.svg','kp-c6257e00.svg','kp-683c76e7.svg','kp-80892272.svg',
  'kp-272dc8b7.svg','kp-cca55fb1.svg','kp-b76ea81b.svg','kp-95086cdc.svg','kp-b8ca960f.svg','kp-9becb7d9.svg','kp-1fb81dd5.svg','kp-dceddd35.svg',
  'kp-499e5611.svg','kp-f6863c5e.svg','kp-6716a7e9.svg','kp-35938470.svg','kp-577c2732.svg','kp-b3969a55.svg','kp-3c7018b0.svg','kp-1903ca7a.svg',
  'kp-d097ed50.svg','kp-98a165bb.svg','kp-b77d0aba.svg','kp-a32d7af8.svg','kp-0df95f43.svg','kp-3e58f9a9.svg','kp-97c40891.svg','kp-d2a708a4.svg',
  'kp-8bc55d5d.svg','kp-5c39cff6.svg','kp-21e029dd.svg','kp-c7fc312e.svg','kp-99fe0ea8.svg','kp-049ec434.svg','kp-c3c3d609.svg','kp-b3275106.svg',
  'kp-67ae7da7.svg','kp-eb4de658.svg','kp-2bd891fe.svg','kp-03002ecc.svg','kp-7976c5e1.svg','kp-c9749788.svg','kp-6ada91c8.svg','kp-f7709d9d.svg',
  'kp-2d3a2176.svg','kp-67bb8db9.svg','kp-d49d7975.svg','kp-f85a1d48.svg','kp-f42dcbec.svg','kp-6daea812.svg','kp-d0771a42.svg','kp-c69a1964.svg',
  'kp-f533153a.svg','kp-24515f12.svg','kp-a674002c.svg','kp-c42042f0.svg','kp-e70cbef5.svg','kp-7cccb297.svg','kp-ee9d0ac6.svg','kp-c178dca9.svg',
  'kp-7d82190e.svg','kp-7ba837f6.svg','kp-07b81982.svg','kp-1dfa22f1.svg','kp-e1f76061.svg','kp-8cc9b81f.svg','kp-35db5e52.svg','kp-84f55c0f.svg',
  'kp-6fb7701e.svg','kp-67d51055.svg','kp-6fec8b12.svg','kp-0f1cc1be.svg','kp-517a8aab.svg','kp-de04de61.svg','kp-fc68b11e.svg','kp-fe82b0b2.svg',
  'kp-8e43b548.svg','kp-2be95e52.svg','kp-95e78f07.svg','kp-251549f5.svg','kp-8c375716.svg','kp-41bedc8c.svg','kp-b819b6b8.svg','kp-e3b141f9.svg',
  'kp-06afa4b6.svg','kp-02484b18.svg','kp-80f38f75.svg','kp-bdb94244.svg','kp-70891395.svg','kp-b4e8f7dd.svg','kp-a5f5a7be.svg','kp-6426b671.svg',
  'kp-09b97b22.svg','kp-e954fc04.svg','kp-3bddf1da.svg','kp-227832ca.svg','kp-89258ba5.svg','kp-e81acda4.svg','kp-46cec35a.svg','kp-d6eea357.svg',
  'kp-93dce114.svg'
].map(f => './figures/subject/' + f);
const DATA_FILES = [
  './frontend-data/math.json',
  './frontend-data/subjects-index.json',
  './frontend-data/subj-chinese.json',
  './frontend-data/subj-english.json',
  './frontend-data/subj-science.json',
  './frontend-data/subj-politics.json',
  './frontend-data/subj-physical-education.json',
  './frontend-data/subj-music.json',
  './frontend-data/subj-fine-arts.json'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(c => c.addAll(PRECACHE.concat(GEOMETRY_SVGS, SUBJECT_SVGS, CONCEPT_SVGS))).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() =>
      // 清理同桶内旧版本数据缓存（fetch 带 ?v= 版本号，旧 URL 缓存不再使用）
      caches.open(CACHE_NAME).then(c =>
        c.keys().then(reqs =>
          Promise.all(reqs
            .filter(r => r.searchParams.get('v') && r.searchParams.get('v') !== DATA_VERSION)
            .map(r => c.delete(r)))
        )
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // 只处理同源 GET
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  // HTML 文档：网络优先（缓存仅作断网兜底），保证改代码后用户端立刻拿到新版
  const isHtml = e.request.mode === 'navigate' ||
    (e.request.headers.get('accept') || '').includes('text/html');
  if (isHtml) {
    e.respondWith(
      fetch(e.request).then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => caches.match(e.request))
    );
    return;
  }

  // SVG 图片：网络优先 + 缓存兜底 —— 配图更新后用户端立刻拿到新图，
  // 旧 SW 缓存不会再喂旧图/裂图（断网时用缓存兜底）
  if (url.pathname.endsWith('.svg')) {
    e.respondWith(
      fetch(e.request).then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => caches.match(e.request))
    );
    return;
  }

  // 静态资源（JSON/JS/CSS）：缓存优先 + 后台更新
  e.respondWith(
    caches.match(e.request).then(cached => {
      const network = fetch(e.request).then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});