/**
 * 公积金提取额度计算器
 *
 * 租房：上海/北京按城市月度上限、深圳按月缴存额 80%、其他城市按用户填写限额，
 *       均 × 12 且不超过账户余额
 * 购房：不超过实际购房支出，且不超过账户余额
 * 还贷：不超过当年还款额，且不超过账户余额
 *
 * 口径依据知识库文章 mp-20261024-ai-housing-fund-withdraw：
 * 国家层面只规定提取情形，具体额度由各地公积金管理委员会确定。
 */
import type {
  CalcOutcome,
  FundWithdrawCity,
  FundWithdrawScene,
  HousingFundWithdrawInput,
} from '../../types';
import { HOUSING_FUND_WITHDRAW_POLICY } from '../../data/policies';
import { formatMoney } from '../format';

const SCENE_LABELS: Record<FundWithdrawScene, string> = {
  rent: '租房提取',
  purchase: '购房提取',
  mortgage: '还贷提取',
};

const CITY_LABELS: Record<FundWithdrawCity, string> = {
  shanghai: '上海',
  beijing: '北京',
  shenzhen: '深圳',
  other: '其他城市',
};

export function calcHousingFundWithdraw(input: HousingFundWithdrawInput): CalcOutcome {
  const policy = HOUSING_FUND_WITHDRAW_POLICY;
  const notes: string[] = [
    policy.note,
    '提取额度以当地公积金中心审核为准。数据来源：' + policy.source,
  ];
  const sceneLabel = SCENE_LABELS[input.scene];
  const cityLabel = CITY_LABELS[input.city];

  if (input.balance <= 0) {
    return {
      primaryLabel: '可提取额度',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['请输入大于 0 的公积金账户余额。', ...notes],
    };
  }

  let cap = 0;
  let basis = '';
  let monthlyCap: number | null = null;
  if (input.scene === 'rent') {
    const preset = policy.rentMonthlyCap[input.city];
    if (input.city === 'shenzhen') {
      monthlyCap = Math.max(0, input.monthlyContribution) * policy.shenzhenRatio;
      basis = `${cityLabel}月缴存额 ${formatMoney(input.monthlyContribution)} × ${Math.round(
        policy.shenzhenRatio * 100,
      )}% × 12 个月`;
    } else if (preset !== null) {
      monthlyCap = preset;
      basis = `${cityLabel}月度上限 ${formatMoney(preset)} × 12 个月`;
    } else {
      monthlyCap = Math.max(0, input.customMonthlyCap);
      basis = `${cityLabel}月度上限 ${formatMoney(monthlyCap)}（自行填写）× 12 个月`;
    }
    cap = monthlyCap * 12;
    notes.push(`${cityLabel}口径：${policy.cityNotes[input.city]}`);
  } else if (input.scene === 'purchase') {
    cap = Math.max(0, input.purchaseAmount);
    basis = '不超过实际购房支出';
  } else {
    cap = Math.max(0, input.annualRepayment);
    basis = '不超过当年还款额';
  }

  const amount = Math.min(input.balance, cap);

  return {
    primaryLabel: '可提取额度',
    primaryValue: formatMoney(amount),
    lines: [
      { label: '提取场景', value: sceneLabel },
      ...(input.scene === 'rent'
        ? [
            { label: '城市', value: cityLabel },
            {
              label: '月度提取上限',
              value: monthlyCap === null ? '—' : formatMoney(monthlyCap),
              hint: policy.cityNotes[input.city],
            },
          ]
        : []),
      { label: '账户余额', value: formatMoney(input.balance) },
      { label: '计算上限', value: formatMoney(cap), hint: basis },
      { label: '可提取额度', value: formatMoney(amount), highlight: true },
      { label: '提取后余额', value: formatMoney(input.balance - amount) },
      { label: '计算依据', value: basis },
    ],
    notes,
  };
}
