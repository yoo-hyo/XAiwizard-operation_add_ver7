import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, CalendarDays, CalendarRange, Database } from 'lucide-react';
import { getFeatureStore } from '../utils/api';
import usePopupWindow from '../hooks/usePopupWindow';

const MODELS_PER_PAGE = 6;

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min, max, fixed = 3) {
  return (Math.random() * (max - min) + min).toFixed(fixed);
}

function randomPercent(min, max, fixed = 1) {
  return randomFloat(min, max, fixed) + '%';
}

const MODELS = [
  {
    id: 'M001',
    name: '최적의 조달묶음 판단모델',
    taskType: '분류',
    type: 'K-means Cluster & Hierarchical Cluster Method',
    status: 'deployed',
    created: '2026-03-01',
    schedule: '매주 월요일 09:00',
    lastRun: '2026-03-17 09:00',
    nextRun: '2026-03-24 09:00',
    lastResult: '성공 (Success)',
    owner: '군수자원획득/데이터분석과',
    endpoint: '/api/cluster/bundle',
    metrics: [
      { label: '실루엣 점수 (Silhouette Score)', value: randomFloat(0.65, 0.95), helper: '군집 간 분리도' },
      { label: '데이비스-볼딘 지수 (Davies-Bouldin)', value: randomFloat(0.25, 1.1, 2), helper: '군집 품질 안정성' },
      { label: '군집 수 (Clusters)', value: String(randomInt(3, 8)), helper: '현재 운영 군집 수' },
      { label: '관성 (Inertia)', value: randomFloat(80, 180, 1), helper: '군집 내부 거리 합' },
    ],
    sourceIndexes: [0, 1],
    fallbackSources: [
      { category: '데이터 저장소', table: '묶음정비이력', detail: '묶음 정비 단위별 작업 실적과 구성 품목 이력' },
      { category: '데이터 저장소', table: '품목유사도지표', detail: '품목 간 정비 주기·특성 유사도 산출 테이블' },
    ],
    fallbackNote: '묶음분류 운영 예시는 K-means와 계층적 군집화를 함께 사용해 대상 품목군을 나누도록 구성했습니다.',
  },
  {
    id: 'M002',
    name: '수리부속 수요예측 모델',
    taskType: '예측',
    type: '의사결정나무 (Decision Tree)',
    status: 'deployed',
    created: '2026-03-02',
    schedule: '매일 08:00',
    lastRun: '2026-03-17 08:00',
    nextRun: '2026-03-18 08:00',
    lastResult: '성공 (Success)',
    owner: '군수 인공지능/소프트웨어개발과',
    endpoint: '/api/predict/repair-parts-demand',
    metrics: [
      { label: '결정계수 (R2)', value: randomFloat(0.70, 0.95), helper: '예측 설명력' },
      { label: '평균제곱근오차 (RMSE)', value: randomFloat(4, 13, 1), helper: '수요 예측 오차 크기' },
      { label: '평균절대오차 (MAE)', value: randomFloat(3, 9, 1), helper: '평균 절대 오차' },
      { label: '평균절대백분율오차 (MAPE)', value: randomPercent(5, 15), helper: '수요 예측의 백분율 오차' },
    ],
    sourceIndexes: [1, 2],
    fallbackSources: [
      { category: '데이터 저장소', table: '수리부속불출이력', detail: '수리부속 불출, 소모, 반납 이력 집계' },
      { category: '데이터 저장소', table: '정비일정계획', detail: '정비 계획과 소요 예측 기준 정보' },
    ],
    fallbackNote: '수리부속 수요 예측 예시는 Decision Tree 기반으로 일별 소요량을 추정하는 형태로 구성했습니다.',
  },
  {
    id: 'M003',
    name: '장비폐기율 예측모델',
    taskType: '예측',
    type: '베이지안 모델 (Bayesian)',
    status: 'deployed',
    created: '2026-03-03',
    schedule: '매주 화요일 14:00',
    lastRun: '2026-03-11 14:00',
    nextRun: '2026-03-18 14:00',
    lastResult: '성공 (Success)',
    owner: '장비정비계획과',
    endpoint: '/api/predict/disposal-rate',
    metrics: [
      { label: '결정계수 (R2)', value: randomFloat(0.68, 0.93), helper: '폐기율 설명력' },
      { label: '평균제곱근오차 (RMSE)', value: randomFloat(4, 13, 1), helper: '폐기율 예측 오차' },
      { label: '평균절대오차 (MAE)', value: randomFloat(3, 9, 1), helper: '평균 절대 오차' },
      { label: '평균절대백분율오차 (MAPE)', value: randomPercent(6, 16), helper: '폐기율 예측의 백분율 오차' },
    ],
    sourceIndexes: [2, 3],
    fallbackSources: [
      { category: '데이터 저장소', table: '장비폐기이력', detail: '장비별 폐기 사유와 시점 이력 데이터' },
      { category: '데이터 저장소', table: '운용연한현황', detail: '장비 운용연한, 상태등급, 정비비 누적 정보' },
    ],
    fallbackNote: '장비 폐기율 예측 예시는 Bayesian 접근으로 장비 상태와 운용연한에 따른 폐기 확률을 산출합니다.',
  },
  {
    id: 'M004',
    name: '창정비 대상품목선정모델',
    taskType: '분류',
    type: '랜덤 포레스트 (Random Forest)',
    status: 'deployed',
    created: '2026-03-04',
    schedule: '매주 수요일 10:00',
    lastRun: '2026-03-12 10:00',
    nextRun: '2026-03-19 10:00',
    lastResult: '성공 (Success)',
    owner: '장비정비계획과',
    endpoint: '/api/classify/depot-maintenance-items',
    metrics: [
      { label: '정확도 (Accuracy)', value: randomFloat(0.70, 0.97), helper: '전체 분류 정확도' },
      { label: '정밀도 (Precision)', value: randomFloat(0.70, 0.97), helper: '선정 품목 정밀도' },
      { label: '재현율 (Recall)', value: randomFloat(0.65, 0.95), helper: '실제 대상 탐지율' },
      { label: 'F1 점수 (F1-Score)', value: randomFloat(0.70, 0.96), helper: '선정 분류 균형 지표' },
    ],
    sourceIndexes: [3, 4],
    fallbackSources: [
      { category: '데이터 저장소', table: '창정비실적', detail: '창정비 입고 품목과 정비 결과 이력' },
      { category: '데이터 저장소', table: '품목건전성평가', detail: '고장 빈도, 중요도, 조달난이도 평가 데이터' },
    ],
    fallbackNote: '창정비 대상품목 선정 분류 예시는 Random Forest로 중요도와 정비 이력을 함께 반영합니다.',
  },
  {
    id: 'M005',
    name: '수송계획수립 자동화 모델',
    taskType: '예측',
    type: 'XGBoost 회귀 (XGBoost Regressor)',
    status: 'deployed',
    created: '2026-03-05',
    schedule: '매주 목요일 15:00',
    lastRun: '2026-03-13 15:00',
    nextRun: '2026-03-20 15:00',
    lastResult: '성공 (Success)',
    owner: '수송과',
    endpoint: '/api/predict/drone-battery-standardization',
    metrics: [
      { label: '결정계수 (R2)', value: randomFloat(0.65, 0.92), helper: '표준화 예측 설명력' },
      { label: '평균제곱근오차 (RMSE)', value: randomFloat(4, 14, 1), helper: '규격 예측 오차' },
      { label: '평균절대오차 (MAE)', value: randomFloat(3, 9, 1), helper: '평균 절대 오차' },
      { label: '평균절대백분율오차 (MAPE)', value: randomPercent(6, 18), helper: '표준화 예측 오차율' },
    ],
    sourceIndexes: [0, 4],
    fallbackSources: [
      { category: '데이터 저장소', table: '드론전지제원', detail: '전압, 용량, 중량 등 전지 제원 정보' },
      { category: '데이터 저장소', table: '임무운용패턴', detail: '기체별 운용시간과 충방전 패턴 데이터' },
    ],
    fallbackNote: '수송계획수립 자동화 예시는 XGBoost 회귀 기반으로 비용·적재율·운행시간을 종합 예측하도록 구성했습니다.',
  },
  {
    id: 'M006',
    name: '탄약 물류판단 모델',
    taskType: '분류',
    type: '그래디언트 부스팅 분류 (Gradient Boosting Classifier)',
    status: 'deployed',
    created: '2026-03-06',
    schedule: '매일 13:00',
    lastRun: '2026-03-17 13:00',
    nextRun: '2026-03-18 13:00',
    lastResult: '성공 (Success)',
    owner: '탄약기술시험평가실',
    endpoint: '/api/classify/ammunition-logistics',
    metrics: [
      { label: '정확도 (Accuracy)', value: randomFloat(0.70, 0.96), helper: '물류 판단 분류 정확도' },
      { label: '정밀도 (Precision)', value: randomFloat(0.70, 0.96), helper: '판단 결과 정밀도' },
      { label: '재현율 (Recall)', value: randomFloat(0.65, 0.94), helper: '실제 분류 탐지율' },
      { label: 'F1 점수 (F1-Score)', value: randomFloat(0.70, 0.95), helper: '분류 균형 지표' },
    ],
    sourceIndexes: [1, 3],
    fallbackSources: [
      { category: '데이터 저장소', table: '탄약입출고이력', detail: '탄약 입출고, 이동, 보급 요청 이력' },
      { category: '데이터 저장소', table: '위험등급판정', detail: '탄약 위험등급과 보관 조건 판정 정보' },
    ],
    fallbackNote: '탄약 물류판단 분류 예시는 Gradient Boosting 분류 기반으로 위험도와 보급 우선순위를 함께 판단하도록 구성했습니다.',
  },
  {
    id: 'M007',
    name: '군수품 제원 정보 분류모델',
    taskType: '예측',
    type: 'LightGBM 분류 (LightGBM Classifier)',
    status: 'deployed',
    created: '2026-03-07',
    schedule: '매주 금요일 16:00',
    lastRun: '2026-03-15 16:00',
    nextRun: '2026-03-27 16:00',
    lastResult: '성공 (Success)',
    owner: '보급운영과',
    endpoint: '/api/predict/spec-validation',
    metrics: [
      { label: '결정계수 (R2)', value: randomFloat(0.62, 0.91), helper: '검증 예측 설명력' },
      { label: '평균제곱근오차 (RMSE)', value: randomFloat(5, 15, 1), helper: '검증 예측 오차' },
      { label: '평균절대오차 (MAE)', value: randomFloat(3, 10, 1), helper: '평균 절대 오차' },
      { label: '평균절대백분율오차 (MAPE)', value: randomPercent(7, 20), helper: '검증 결과 오차율' },
    ],
    sourceIndexes: [2, 4],
    fallbackSources: [
      { category: '데이터 저장소', table: '군수품제원원본', detail: '군수품 제원 원본과 변경 이력 데이터' },
      { category: '데이터 저장소', table: '검증룰셋', detail: '제원 검증 규칙과 오류 판정 기준 정보' },
    ],
    fallbackNote: '군수품 제원 정보 분류 예시는 LightGBM 분류 기반으로 제원 오류 패턴과 이상치를 함께 분류하도록 구성했습니다.',
  },
];
const MODEL_SUMMARY_BY_ID = {
  M001: '조달 우선순위와 품목 유사도를 바탕으로 최적의 조달 묶음을 판단하는 모델입니다.',
  M002: '운용/정비 이력을 기반으로 수리부속 수요를 예측하는 모델입니다.',
  M003: '장비 상태와 운용 이력을 반영해 폐기율을 예측하는 모델입니다.',
  M004: '정비 실적과 건전성 데이터를 이용해 창정비 대상 품목을 선정하는 모델입니다.',
  M005: '운행 조건과 자원 제약을 반영해 수송계획을 자동 수립하는 모델입니다.',
  M006: '입출고 및 위험도 정보를 활용해 탄약 물류 판단을 지원하는 모델입니다.',
  M007: '군수품 제원 정보를 자동 분류하고 이상치를 식별하는 모델입니다.',
};
const MODEL_OPERATION_RESULT_BY_ID = {
  M001: [
    {
      label: '운영결과',
      value: [
        '군집 분류 결과',
        `품목군 A: 군집 ${randomInt(1, 5)}`,
        `품목군 B: 군집 ${randomInt(1, 5)}`,
        `품목군 C: 군집 ${randomInt(1, 5)}`,
        `품목군 D: 군집 ${randomInt(1, 5)}`,
      ].join('\n'),
      tone: 'good',
    },
  ],
  M002: [
    {
      label: '운영결과',
      value: [
        '월별 수요 예측',
        `베어링: ${randomInt(80, 220)}`,
        `오일씰: ${randomInt(60, 180)}`,
        `필터: ${randomInt(40, 140)}`,
        `벨트: ${randomInt(50, 170)}`,
        `가스켓: ${randomInt(70, 210)}`,
      ].join('\n'),
      tone: 'good',
    },
  ],
  M003: [
    {
      label: '운영결과',
      value: [
        '폐기율 예측 결과',
        `장비 A: ${randomFloat(0.05, 0.30, 2)}`,
        `장비 B: ${randomFloat(0.05, 0.30, 2)}`,
        `장비 C: ${randomFloat(0.05, 0.30, 2)}`,
        `장비 D: ${randomFloat(0.05, 0.30, 2)}`,
      ].join('\n'),
      tone: 'good',
    },
  ],
  M004: [
    {
      label: '운영결과',
      value: [
        '품목 분류 결과',
        `품목 A: ${['대상', '비대상', '우선검토'][randomInt(0, 2)]}`,
        `품목 B: ${['대상', '비대상', '우선검토'][randomInt(0, 2)]}`,
        `품목 C: ${['대상', '비대상', '우선검토'][randomInt(0, 2)]}`,
        `품목 D: ${['대상', '비대상', '우선검토'][randomInt(0, 2)]}`,
      ].join('\n'),
      tone: 'good',
    },
  ],
  M005: [
    {
      label: '운영결과',
      value: [
        '수송계획 자동화 결과',
        `노선 A: 비용 ${randomInt(1200, 3500)}`,
        `노선 B: 비용 ${randomInt(1200, 3500)}`,
        `노선 C: 비용 ${randomInt(1200, 3500)}`,
        `평균 적재율: ${randomPercent(65, 98)}`,
      ].join('\n'),
      tone: 'good',
    },
  ],
  M006: [
    {
      label: '운영결과',
      value: [
        '물류 판단 결과',
        `건 1: ${['주의', '정상', '우선보급'][randomInt(0, 2)]}`,
        `건 2: ${['주의', '정상', '우선보급'][randomInt(0, 2)]}`,
        `건 3: ${['주의', '정상', '우선보급'][randomInt(0, 2)]}`,
        `건 4: ${['주의', '정상', '우선보급'][randomInt(0, 2)]}`,
      ].join('\n'),
      tone: 'good',
    },
  ],
  M007: [
    {
      label: '운영결과',
      value: [
        '제원 정보 분류 결과',
        `항목 A: ${['정상', '주의', '이상치 의심'][randomInt(0, 2)]}`,
        `항목 B: ${['정상', '주의', '이상치 의심'][randomInt(0, 2)]}`,
        `항목 C: ${['정상', '주의', '이상치 의심'][randomInt(0, 2)]}`,
        `항목 D: ${['정상', '주의', '이상치 의심'][randomInt(0, 2)]}`,
      ].join('\n'),
      tone: 'caution',
    },
  ],
};
const STATUS_META = {
  deployed: { text: '\uC6B4\uC601 \uC911', background: '#d4edda', color: '#155724', border: '#b8dfc2' },
  stopped: { text: '중지됨', background: '#f3f4f6', color: '#4b5563', border: '#d1d5db' },
  testing: { text: '검증 중', background: '#fff7e6', color: '#b45309', border: '#f3d19c' },
};

const TASK_META = {
  분류: { background: '#eaf6ff', color: '#1f5f8b', border: '#c6e2f7' },
  예측: { background: '#f3ecff', color: '#6a3dad', border: '#dcccf7' },
};

const SCHEDULE_BADGE_META = {
  일간: { background: '#eefaf2', color: '#237a47', border: '#c9e8d4' },
  주간: { background: '#eef4ff', color: '#2f5fb7', border: '#cddaf6' },
  월간: { background: '#fff5ea', color: '#b96a12', border: '#f0d2ad' },
  미설정: { background: '#f4f7fb', color: '#4f6b88', border: '#d4deea' },
};

const RESULT_META = {
  success: { background: '#eaf7ee', color: '#1f8f55', border: '#b8e3ca' },
  fail: { background: '#fff0ef', color: '#d14b3f', border: '#f2c2bd' },
};

const METRIC_TONE_META = {
  good: { text: '좋음', background: '#eaf7ee', color: '#1f8f55', border: '#b8e3ca' },
  caution: { text: '주의', background: '#fff4e8', color: '#b35b00', border: '#f1d3ae' },
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getResultTone(lastResult) {
  return lastResult.includes('실패') || lastResult.includes('Fail') ? RESULT_META.fail : RESULT_META.success;
}

function getScheduleResultLabel(lastResult) {
  return lastResult.includes('실패') || lastResult.includes('Fail')
    ? '스케쥴링 실패 (Scheduling Fail)'
    : '스케쥴링 성공 (Scheduling Success)';
}

function getScheduleIntervalLabel(lastRun, nextRun) {
  const prev = new Date(lastRun);
  const next = new Date(nextRun);

  if (Number.isNaN(prev.getTime()) || Number.isNaN(next.getTime())) {
    return '\uBBF8\uC124\uC815';
  }

  const diffMs = Math.abs(next.getTime() - prev.getTime());
  const diffDays = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));
  return `${diffDays}\uC77C`;
}

function formatScheduleDisplay(schedule) {
  const value = String(schedule || '').trim();

  if (!value || value === '-') {
    return '미설정';
  }

  const dailyMatch = value.match(/^매일\s+(\d{2}:\d{2})$/);
  if (dailyMatch) {
    return '일간(' + dailyMatch[1] + ' 실행)';
  }

  const weeklyMatch = value.match(/^매주\s+([^\s]+)\s+(\d{2}:\d{2})$/);
  if (weeklyMatch) {
    const day = weeklyMatch[1].replace('요일', '');
    return '주간(' + day + ', ' + weeklyMatch[2] + ' 실행)';
  }

  const monthlyMatch = value.match(/^매월\s+(\d{1,2})일\s+(\d{2}:\d{2})$/);
  if (monthlyMatch) {
    return '월간(' + monthlyMatch[1] + '일, ' + monthlyMatch[2] + ' 실행)';
  }

  return value;
}

function getScheduleBadgeLabel(schedule) {
  const value = String(schedule || '').trim();

  if (!value || value === '-') {
    return '미설정';
  }

  if (value.startsWith('매일')) {
    return '일간';
  }

  if (value.startsWith('매주')) {
    return '주간';
  }

  if (value.startsWith('매월')) {
    return '월간';
  }

  return '미설정';
}

function getScheduleBadgeMeta(schedule) {
  const label = getScheduleBadgeLabel(schedule);
  return SCHEDULE_BADGE_META[label] || SCHEDULE_BADGE_META.미설정;
}
function getOperationNote(lastResult, modelId) {
  if (lastResult.includes('실패') || lastResult.includes('Fail')) {
    const errorReasonById = {
      M007: '오류 - 제원 검증 규칙 적용 중 입력 데이터 형식 불일치 발생',
    };

    return errorReasonById[modelId] || '오류 - 실행 중 예외가 발생해 결과를 생성하지 못함';
  }

  return '정상 작동';
}

function getMetricNumericValue(metricValue) {
  return Number.parseFloat(String(metricValue).replace(/,/g, '').replace('%', ''));
}
function getMetricTone(metric) {
  const label = metric.label.toLowerCase();
  const value = getMetricNumericValue(metric.value);

  if (Number.isNaN(value)) {
    return METRIC_TONE_META.caution;
  }

  if (
    label.includes('accuracy') ||
    label.includes('precision') ||
    label.includes('recall') ||
    label.includes('f1') ||
    label.includes('r2') ||
    label.includes('silhouette')
  ) {
    return value >= 0.8 ? METRIC_TONE_META.good : METRIC_TONE_META.caution;
  }

  if (label.includes('rmse')) {
    return value <= 10 ? METRIC_TONE_META.good : METRIC_TONE_META.caution;
  }

  if (label.includes('mae')) {
    return value <= 7 ? METRIC_TONE_META.good : METRIC_TONE_META.caution;
  }

  if (label.includes('mape') || label.includes('smape')) {
    return value <= 10 ? METRIC_TONE_META.good : METRIC_TONE_META.caution;
  }

  if (label.includes('davies-bouldin')) {
    return value <= 1 ? METRIC_TONE_META.good : METRIC_TONE_META.caution;
  }

  if (label.includes('inertia')) {
    return value <= 150 ? METRIC_TONE_META.good : METRIC_TONE_META.caution;
  }

  if (label.includes('clusters')) {
    return value >= 3 && value <= 8 ? METRIC_TONE_META.good : METRIC_TONE_META.caution;
  }

  return METRIC_TONE_META.caution;
}

function buildDataSources(model, datasets) {
  const featureSources = (model.sourceIndexes || [])
    .map((index) => datasets[index])
    .filter(Boolean)
    .map((dataset) => ({
      category: '데이터 저장소',
      table: dataset.name,
      detail: `${dataset.rows?.toLocaleString?.() ?? dataset.rows ?? '-'} rows · ${dataset.cols ?? '-'} cols · 최근 갱신 ${dataset.updated ?? '-'}`,
    }));

  const sources = featureSources.length > 0 ? featureSources : model.fallbackSources;
  return sources.slice(0, 1);
}

function buildDataNote(model, resolvedSources, hasLiveFeatureData) {
  if (!hasLiveFeatureData) {
    return model.fallbackNote;
  }

  const sourceNames = resolvedSources.map((source) => source.table).join(', ');
  return `현재 연결된 실제 데이터 저장소 기준 출처는 ${sourceNames} 입니다. 모델-테이블 직접 매핑 정보가 아직 없어, 운영소에서는 데이터 저장소 목록을 기준으로 보여주고 있습니다.`;
}

function buildPopupHtml(model, sources, note, sourceStatus) {
  const taskMeta = TASK_META[model.taskType] || TASK_META.예측;
  const resultTone = getResultTone(model.lastResult);
  const scheduleResultLabel = getScheduleResultLabel(model.lastResult);
  const operationResults = MODEL_OPERATION_RESULT_BY_ID[model.id] || [];
  const metricsHtml = model.metrics
    .map((item) => {
      const tone = getMetricTone(item);

      return `
        <div style="background:#f8fafc;border:1px solid #d8e2ec;border-radius:8px;padding:16px;">
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;margin-bottom:8px;">
            <div style="font-size:12px;font-weight:700;color:#6b7c93;line-height:1.5;">${escapeHtml(item.label)}</div>
            <span style="display:inline-block;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;background:${tone.background};color:${tone.color};border:1px solid ${tone.border};white-space:nowrap;">${escapeHtml(tone.text)}</span>
          </div>
          <div style="font-size:24px;font-weight:700;color:#2c3e50;">${escapeHtml(item.value)}</div>
          <div style="margin-top:6px;font-size:12px;color:#7f8c8d;">${escapeHtml(item.helper)}</div>
        </div>
      `;
    })
    .join('');

  const operationResultHtml = operationResults
    .map((item, index) => {
      const tone = item.tone === 'good' ? METRIC_TONE_META.good : METRIC_TONE_META.caution;
      const resultLines = String(item.value)
        .split(/\\n|\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      const summary = resultLines[0] || '-';
      const rows = resultLines.slice(1);
      const previewRows = rows.slice(0, 3)
        .map((row) => {
          const [label, ...rest] = row.split(':');
          const value = rest.join(':').trim();
          return `
            <tr>
              <td style="padding:8px 10px;border:1px solid #d8e2ec;font-weight:700;color:#334e68;background:#f8fbfd;">${escapeHtml(label.trim())}</td>
              <td style="padding:8px 10px;border:1px solid #d8e2ec;color:#2c3e50;">${escapeHtml(value || '-')}</td>
            </tr>
          `;
        })
        .join('');
      const fullRows = rows
        .map((row) => {
          const [label, ...rest] = row.split(':');
          const value = rest.join(':').trim();
          return `
            <tr>
              <td style="padding:10px 12px;border:1px solid #d8e2ec;font-weight:700;color:#334e68;background:#f8fbfd;">${escapeHtml(label.trim())}</td>
              <td style="padding:10px 12px;border:1px solid #d8e2ec;color:#2c3e50;">${escapeHtml(value || '-')}</td>
            </tr>
          `;
        })
        .join('');
      const fullTableHtml = `
        <div style="padding:8px 4px 0;">
          <div style="font-size:22px;font-weight:800;color:#2c3e50;margin-bottom:16px;">${escapeHtml(model.name)} 운영결과 보기</div>
          <div style="font-size:14px;font-weight:700;color:#6b7c93;margin-bottom:12px;">${escapeHtml(item.label)}</div>
          <div style="font-size:16px;font-weight:700;color:#2c3e50;margin-bottom:14px;">${escapeHtml(summary)}</div>
          <table style="width:100%;border-collapse:collapse;font-size:.92rem;background:#fff;">
            <thead>
              <tr>
                <th style="padding:10px 12px;border:1px solid #d8e2ec;background:#34495e;color:#fff;text-align:left;">항목</th>
                <th style="padding:10px 12px;border:1px solid #d8e2ec;background:#34495e;color:#fff;text-align:left;">결과</th>
              </tr>
            </thead>
            <tbody>${fullRows || `<tr><td colspan="2" style="padding:10px 12px;border:1px solid #d8e2ec;color:#2c3e50;">상세 결과가 없습니다.</td></tr>`}</tbody>
          </table>
        </div>
      `;
      return `
        <div style="background:#f8fafc;border:1px solid #d8e2ec;border-radius:8px;padding:14px;">
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;margin-bottom:8px;">
            <div style="font-size:12px;font-weight:700;color:#6b7c93;line-height:1.5;">${escapeHtml(item.label)}</div>
            <span style="display:inline-block;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:700;background:${tone.background};color:${tone.color};border:1px solid ${tone.border};white-space:nowrap;">${escapeHtml(tone.text)}</span>
          </div>
          <div style="font-size:15px;font-weight:700;color:#2c3e50;line-height:1.6;margin-bottom:${rows.length > 0 ? '10px' : '14px'};">${escapeHtml(summary)}</div>
          ${rows.length > 0 ? `<table style="width:100%;border-collapse:collapse;font-size:.88rem;margin-bottom:12px;"><tbody>${previewRows}</tbody></table>` : ''}
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" onclick="openResultSheet('operation-result-sheet-${index}', '${escapeHtml(model.name)} 운영결과 보기')" style="padding:9px 14px;border-radius:8px;border:1px solid #3498db;background:#fff;color:#3498db;font-weight:700;font-size:.84rem;cursor:pointer;">결과 보기</button>
            <button type="button" onclick="downloadResultCsv('operation-result-sheet-${index}', '${escapeHtml(model.name)}_운영결과.csv')" style="padding:9px 14px;border-radius:8px;border:1px solid #2c7a7b;background:#fff;color:#2c7a7b;font-weight:700;font-size:.84rem;cursor:pointer;">파일 다운로드</button>

          </div>
          <div id="operation-result-sheet-${index}" style="display:none;">${fullTableHtml}</div>
        </div>
      `;
    })
    .join('');

  const sourceRows = sources
    .map(
      (source) => `
        <div style="display:grid;grid-template-columns:1fr;gap:6px;align-items:start;padding:12px 14px;border-radius:8px;background:#f8fbfd;border:1px solid #e1e8ef;">
          <span style="font-size:12px;font-weight:700;color:#3498db;display:inline-block;">${escapeHtml(source.category)}</span>
          <div>
            <div style="font-weight:700;color:#2c3e50;margin-bottom:4px;">${escapeHtml(source.table)}</div>
            <div style="font-size:.86rem;color:#6b7c93;line-height:1.5;">${escapeHtml(source.detail)}</div>
          </div>
        </div>
      `
    )
    .join('');

  const statusBlock = sourceStatus.loading
    ? '<div class="note">실제 데이터 저장소 정보를 불러오는 중입니다.</div>'
    : sourceStatus.error
      ? `<div class="owarn">${escapeHtml(sourceStatus.error)}</div>`
      : '';

  const modelSummaryText = MODEL_SUMMARY_BY_ID[model.id] || `${model.type} 기반 모델 정보는 추후 기입 예정입니다.`;
  const operationNote = getOperationNote(model.lastResult, model.id);

  return `
    <div style="background:linear-gradient(135deg,#2c3e50 0%,#355c7d 58%,#457b9d 100%);color:#fff;padding:14px 18px;border-radius:12px 12px 0 0;margin:-28px -28px 14px -28px;">
      <h2 style="margin:0;font-size:1.35rem;color:#fff;border-bottom:none;padding-bottom:0;">${escapeHtml(model.name)}</h2>
    </div>\n\n    <div style="background:#fff;border:1px solid #d9e2ec;border-radius:10px;overflow:hidden;margin-bottom:16px;">\n      <div style="padding:12px 16px;border-bottom:1px solid #e6edf5;font-weight:700;color:#2c3e50;background:#f8fafc;">\uBAA8\uB378 \uC815\uBCF4</div>\n      <div style="padding:16px;">\n        <div style="min-height:84px;padding:12px 14px;border-radius:8px;background:#f8fafc;border:1px solid #d8e2ec;line-height:1.7;font-size:.92rem;color:#334e68;white-space:pre-line;">${escapeHtml(modelSummaryText)}</div>\n        <div style="margin-top:10px;padding:10px 12px;border-radius:8px;background:#f2f7fc;border:1px solid #d8e6f2;font-size:.9rem;color:#2c3e50;">\n          <b style="margin-right:6px;">\uC54C\uACE0\uB9AC\uC998</b>${escapeHtml(model.type)}\n        </div>\n      </div>\n    </div>\n\n    <div style="background:#fff;border:1px solid #d9e2ec;border-radius:10px;overflow:hidden;margin-bottom:16px;">
      <div style="padding:12px 16px;border-bottom:1px solid #e6edf5;font-weight:700;color:#2c3e50;background:#f8fafc;">\uC2A4\uCF00\uC904\uB9C1 \uC815\uBCF4</div>
      <div style="padding:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;">
        <div style="background:#f8fafc;border:1px solid #d8e2ec;border-radius:8px;padding:14px;">
          <div style="font-size:12px;font-weight:700;color:#6b7c93;margin-bottom:6px;">\uBAA8\uB378 \uC0DD\uC131\uC77C</div>
          <div style="font-size:15px;font-weight:700;color:#2c3e50;">${escapeHtml(model.created)}</div>
        </div>
        <div style="background:#f8fafc;border:1px solid #d8e2ec;border-radius:8px;padding:14px;">
          <div style="font-size:12px;font-weight:700;color:#6b7c93;margin-bottom:6px;">\uCD5C\uADFC \uC2E4\uD589\uC77C</div>
          <div style="font-size:15px;font-weight:700;color:#2c3e50;">${escapeHtml(model.lastRun)}</div>
        </div>
        <div style="background:#f8fafc;border:1px solid #d8e2ec;border-radius:8px;padding:14px;">
          <div style="font-size:12px;font-weight:700;color:#6b7c93;margin-bottom:6px;">\uB2E4\uC74C \uC2E4\uD589\uC77C</div>
          <div style="font-size:15px;font-weight:700;color:#2c3e50;">${escapeHtml(model.nextRun)}</div>
        </div>
        <div style="background:#f8fafc;border:1px solid #d8e2ec;border-radius:8px;padding:14px;">
          <div style="font-size:12px;font-weight:700;color:#6b7c93;margin-bottom:6px;">\uC2E4\uD589 \uC8FC\uAE30</div>
          <div style="font-size:15px;font-weight:700;color:#2c3e50;">${escapeHtml(formatScheduleDisplay(model.schedule))}</div>
        </div>
      </div>
      <div style="padding:0 16px 16px;">
        <div style="background:#f8fafc;border:1px solid #d8e2ec;border-radius:8px;padding:14px;">
          <div style="font-size:12px;font-weight:700;color:#6b7c93;margin-bottom:6px;">스케줄링 결과 및 특이사항</div>
          <div style="font-size:15px;font-weight:700;color:#2c3e50;">${escapeHtml(operationNote)}</div>
        </div>
      </div>
    <div style="background:#fff;border:1px solid #d9e2ec;border-radius:10px;overflow:hidden;margin-bottom:16px;">
      <div style="padding:12px 16px;border-bottom:1px solid #e6edf5;font-weight:700;color:#2c3e50;background:#f8fafc;">운영결과</div>
      <div style="padding:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">${operationResultHtml}</div>
    </div>


    <div style="background:#fff;border:1px solid #d9e2ec;border-radius:10px;overflow:hidden;">
      <div style="padding:12px 16px;border-bottom:1px solid #e6edf5;font-weight:700;color:#2c3e50;background:#f8fafc;">사용 데이터</div>
      <div style="padding:16px;display:grid;gap:10px;">
        ${statusBlock}
        ${sourceRows}
      </div>

    <div style="background:#fff;border:1px solid #d9e2ec;border-radius:10px;overflow:hidden;margin-bottom:16px;">\n      <div style="padding:12px 16px;border-bottom:1px solid #e6edf5;font-weight:700;color:#2c3e50;background:#f8fafc;">\uBAA8\uB378 \uC131\uB2A5</div>
      <div style="padding:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;">${metricsHtml}</div>
    </div>

    </div>
  `;
}

export default function OperationsPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [taskFilter, setTaskFilter] = useState('all');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [modelNameFilter, setModelNameFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [lastOpenedId, setLastOpenedId] = useState(null);
  const [featureDatasets, setFeatureDatasets] = useState([]);
  const [sourceStatus, setSourceStatus] = useState({ loading: true, error: '' });
  const { openPopup } = usePopupWindow();

  useEffect(() => {
    let cancelled = false;

    async function loadSources() {
      setSourceStatus({ loading: true, error: '' });

      try {
        const featureStoreResult = await getFeatureStore();

        if (cancelled) {
          return;
        }

        const datasets = featureStoreResult?.datasets ?? [];

        setFeatureDatasets(datasets);
        setSourceStatus({
          loading: false,
          error: datasets.length === 0 ? '실제 데이터 저장소 정보를 아직 불러오지 못해 예시 데이터를 표시하고 있습니다.' : '',
        });
      } catch (error) {
        if (!cancelled) {
          setFeatureDatasets([]);
          setSourceStatus({
            loading: false,
            error: '실제 데이터 저장소를 불러오지 못해 예시 데이터를 표시하고 있습니다.',
          });
        }
      }
    }

    loadSources();

    return () => {
      cancelled = true;
    };
  }, []);

  const ownerOptions = useMemo(
    () => Array.from(new Set(MODELS.map((model) => model.owner))),
    [],
  );

  const modelNameOptions = useMemo(
    () => MODELS.map((model) => model.name),
    [],
  );
  const filtered = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();
    const modelNameKeyword = modelNameFilter.trim().toLowerCase();

    return MODELS.filter((model) => {
      const matchesStatus = statusFilter === 'all' || (statusFilter === 'mine' ? model.status === 'deployed' : model.status === statusFilter);
      const matchesTask = taskFilter === 'all' || model.taskType === taskFilter;
      const matchesOwner = ownerFilter === 'all' || model.owner === ownerFilter;
      const matchesModelName = modelNameKeyword.length === 0 || model.name.toLowerCase() === modelNameKeyword;
      const searchTarget = `${model.name} ${model.id} ${model.type} ${model.owner}`.toLowerCase();
      const matchesSearch = keyword.length === 0 || searchTarget.includes(keyword);

      return matchesStatus && matchesTask && matchesOwner && matchesModelName && matchesSearch;
    }).sort((a, b) => {
      const rank = (status) => (status === 'deployed' ? 0 : 1);
      const byStatus = rank(a.status) - rank(b.status);
      if (byStatus !== 0) return byStatus;
      return a.id.localeCompare(b.id);
    });
  }, [modelNameFilter, ownerFilter, searchTerm, statusFilter, taskFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / MODELS_PER_PAGE));

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, taskFilter, ownerFilter, modelNameFilter, searchTerm]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const pagedModels = filtered.slice((currentPage - 1) * MODELS_PER_PAGE, currentPage * MODELS_PER_PAGE);
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);

  const scheduleCounts = useMemo(() => {
    const result = { daily: 0, weekly: 0, monthly: 0, yearly: 0 };

    MODELS.forEach((model) => {
      const schedule = String(model.schedule || '').trim();

      if (schedule.startsWith('매일')) {
        result.daily += 1;
      } else if (schedule.startsWith('매주')) {
        result.weekly += 1;
      } else if (schedule.startsWith('매월')) {
        result.monthly += 1;
      } else if (schedule.startsWith('매년')) {
        result.yearly += 1;
      }
    });

    return result;
  }, []);

  const kpiCards = [
    { key: 'all', label: '전체 모델', value: MODELS.length, Icon: Database, iconColor: '#bfdbfe' },
    { key: 'daily', label: '일간', value: scheduleCounts.daily, Icon: CalendarClock, iconColor: '#a7f3d0' },
    { key: 'weekly', label: '주간', value: scheduleCounts.weekly, Icon: CalendarDays, iconColor: '#93c5fd' },
    { key: 'monthly', label: '월간', value: scheduleCounts.monthly, Icon: CalendarRange, iconColor: '#fde68a' },
  ];

  const handleOpenDetail = (model) => {
    const resolvedSources = buildDataSources(model, featureDatasets);
    const resolvedNote = buildDataNote(model, resolvedSources, featureDatasets.length > 0);
    const html = buildPopupHtml(model, resolvedSources, resolvedNote, sourceStatus);

    setLastOpenedId(model.id);
    openPopup(`${model.name} ${'\uC0C1\uC138\uBCF4\uAE30'}`, html, 980, 760);
  };

  return (
    <div className="page-container" style={{ padding: 24, maxWidth: 1280, margin: '0 auto' }}>
      <section
        style={{
          background: 'linear-gradient(135deg, #2c3e50 0%, #355c7d 58%, #3f6f94 100%)',
          color: '#fff',
          borderRadius: 12,
          padding: '22px 24px',
          boxShadow: '0 8px 24px rgba(44, 62, 80, 0.18)',
          marginBottom: 20,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 56, alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '33px', color: '#fff' }}>{'AI \uC6B4\uC601\uC18C'}</h1>
            
          </div>
          <div style={{ marginLeft: 'auto', width: 'min(100%, 720px)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(150px, 1.2fr) repeat(3, minmax(120px, 1fr))', gap: 8 }}>
              {kpiCards.map(({ key, label, value, Icon, iconColor }) => (
                <div
                  key={key}
                  style={{
                    background: 'linear-gradient(180deg, rgba(72,124,193,0.52) 0%, rgba(54,103,167,0.45) 100%)',
                    borderRadius: 10,
                    padding: '10px 12px',
                    border: '1px solid rgba(132, 184, 245, 0.25)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 14, color: '#e7f2ff', marginBottom: 6, fontWeight: 800, letterSpacing: '0.01em', whiteSpace: 'nowrap' }}>{label}</div>
                      <div style={{ fontSize: 30, lineHeight: 1, fontWeight: 900, color: '#ffffff' }}>{value}</div>
                    </div>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'rgba(46, 98, 170, 0.42)',
                        border: '1px solid rgba(122, 175, 238, 0.25)',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={18} color={iconColor} strokeWidth={2.1} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section
        style={{
          background: '#ffffff',
          border: '1px solid #dfe6ee',
          borderRadius: 12,
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, #34495e 0%, #3d5b78 100%)',
            color: '#fff',
            padding: '14px 18px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontWeight: 800, fontSize: '1.06rem', letterSpacing: '0.04em', color: '#e8f3ff' }}>{'전체 모델'}</div>
        </div>

        <div style={{ padding: 10, background: '#edf2f7', borderBottom: '1px solid #dde5ed' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1.4fr', gap: 10 }}>
            <select
              value={ownerFilter}
              onChange={(event) => setOwnerFilter(event.target.value)}
              style={{
                width: '100%',
                padding: '13px 16px',
                borderRadius: 10,
                border: '1px solid #c9d3df',
                background: '#fff',
                color: '#2c3e50',
                fontSize: '.95rem',
                outline: 'none',
              }}
            >
              <option value="all">운영부서</option>
              {ownerOptions.map((owner) => (
                <option key={owner} value={owner}>{owner}</option>
              ))}
            </select>

            <select
              value={modelNameFilter}
              onChange={(event) => setModelNameFilter(event.target.value)}
              style={{
                width: '100%',
                padding: '13px 16px',
                borderRadius: 10,
                border: '1px solid #c9d3df',
                background: '#fff',
                color: '#2c3e50',
                fontSize: '.95rem',
                outline: 'none',
              }}
            >
              <option value="">모델명</option>
              {modelNameOptions.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>

            <select
              value={taskFilter}
              onChange={(event) => setTaskFilter(event.target.value)}
              style={{
                width: '100%',
                padding: '13px 16px',
                borderRadius: 10,
                border: '1px solid #c9d3df',
                background: '#fff',
                color: '#2c3e50',
                fontSize: '.95rem',
                outline: 'none',
              }}
            >
              <option value="all">모델유형</option>
              <option value="분류">분류</option>
              <option value="예측">예측</option>
            </select>

            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="검색"
              style={{
                width: '100%',
                padding: '13px 16px',
                borderRadius: 10,
                border: '1px solid #c9d3df',
                background: '#fff',
                color: '#2c3e50',
                fontSize: '.95rem',
                outline: 'none',
              }}
            />
          </div>
        </div>
        <div style={{ padding: 18, display: 'grid', gap: 14, background: '#edf2f7' }}>
          {pagedModels.map((model, index) => {
            const taskMeta = TASK_META[model.taskType] || TASK_META.예측;
            const scheduleBadgeLabel = getScheduleBadgeLabel(model.schedule);
            const scheduleBadgeMeta = getScheduleBadgeMeta(model.schedule);
            const isOpened = lastOpenedId === model.id;
            const displayOrder = (currentPage - 1) * MODELS_PER_PAGE + index + 1;

            return (
              <div
                key={model.id}
                style={{
                  background: '#fff',
                  borderRadius: 10,
                  padding: '18px 20px',
                  border: `1px solid ${isOpened ? '#3498db' : '#dde5ed'}`,
                  boxShadow: isOpened ? '0 0 0 3px rgba(52, 152, 219, 0.12)' : '0 2px 8px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'center' }}>
                  <div>
                    <div style={{ display: 'grid', gridTemplateColumns: '50px 1px 1fr', columnGap: 16, rowGap: 8, alignItems: 'center' }}>
                      <div
                        style={{
                          color: '#6b7c93',
                          fontSize: '1.08rem',
                          fontWeight: 900,
                          letterSpacing: '.04em',
                          minWidth: 34,
                          textAlign: 'center',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gridRow: '1 / span 2',
                          alignSelf: 'stretch',
                        }}
                      >
                        {displayOrder}
                      </div>
                      <span style={{ width: 1, alignSelf: 'stretch', background: '#d9e2ec', flexShrink: 0, gridRow: '1 / span 2' }} />
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: '1.05rem', color: '#2c3e50' }}>{model.name}</span>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 10px',
                            borderRadius: 999,
                            fontSize: '.8rem',
                            fontWeight: 700,
                            background: taskMeta.background,
                            color: taskMeta.color,
                            border: `1px solid ${taskMeta.border}`,
                          }}
                        >
                          {model.taskType}
                        </span>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 10px',
                            borderRadius: 999,
                            fontSize: '.8rem',
                            fontWeight: 700,
                            background: scheduleBadgeMeta.background,
                            color: scheduleBadgeMeta.color,
                            border: `1px solid ${scheduleBadgeMeta.border}`,
                          }}
                        >
                          {scheduleBadgeLabel}
                        </span>
                        <span style={{ color: '#6b7c93', fontSize: '.82rem', fontWeight: 600 }}>{model.owner}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', color: '#6b7c93', fontSize: '.85rem' }}>
                        <span>{'\uBAA8\uB378 ID '}{model.id}</span>
                        <span>{'\uBAA8\uB378 \uC0DD\uC131\uC77C '}{model.created}</span>
                        <span>{'\uCD5C\uADFC \uC2E4\uD589\uC77C '}{model.lastRun}</span>
                        <span>{'\uB2E4\uC74C \uC2E4\uD589\uC77C '}{model.nextRun}</span>
                    </div>
                  </div>
                  </div>
                  <button
                    onClick={() => handleOpenDetail(model)}
                    style={{
                      padding: '9px 16px',
                      borderRadius: 8,
                      border: '1px solid #3498db',
                      background: isOpened ? '#3498db' : '#fff',
                      color: isOpened ? '#fff' : '#3498db',
                      cursor: 'pointer',
                      fontWeight: 700,
                      fontSize: '.85rem',
                    }}
                  >
                    상세보기
                  </button>
              </div>
                </div>
            );
          })}

          {pagedModels.length === 0 ? (
            <div
              style={{
                background: '#fff',
                borderRadius: 10,
                padding: '32px 20px',
                border: '1px solid #dde5ed',
                color: '#6b7c93',
                textAlign: 'center',
                fontSize: '.95rem',
              }}
            >
              검색 조건에 맞는 모델이 없습니다.
            </div>
          ) : null}

          {totalPages > 1 ? (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10, paddingTop: 8 }}>
              <button
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={currentPage === 1}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 999,
                  border: 'none',
                  background: 'transparent',
                  color: currentPage === 1 ? '#c7cfd8' : '#34495e',
                  cursor: currentPage === 1 ? 'default' : 'pointer',
                  fontSize: 24,
                  lineHeight: 1,
                }}
                aria-label="이전 페이지"
              >
                {'<'}
              </button>

              {pageNumbers.map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  style={{
                    minWidth: 32,
                    height: 36,
                    border: 'none',
                    background: 'transparent',
                    color: currentPage === page ? '#2ecc71' : '#111827',
                    fontSize: '1.1rem',
                    fontWeight: currentPage === page ? 700 : 600,
                    cursor: 'pointer',
                  }}
                >
                  {page}
                </button>
              ))}

              <button
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                disabled={currentPage === totalPages}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 999,
                  border: 'none',
                  background: 'transparent',
                  color: currentPage === totalPages ? '#c7cfd8' : '#34495e',
                  cursor: currentPage === totalPages ? 'default' : 'pointer',
                  fontSize: 24,
                  lineHeight: 1,
                }}
                aria-label="다음 페이지"
              >
                {'>'}
              </button>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}







































