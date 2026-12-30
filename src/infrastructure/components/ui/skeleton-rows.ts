export interface SkeletonRowSpec {
  titleWidth: number;
  metaWidth: number;
  amountWidth: number;
}

export const HOME_SKELETON_ROWS: readonly SkeletonRowSpec[] = [
  { titleWidth: 136, metaWidth: 86, amountWidth: 68 },
  { titleWidth: 112, metaWidth: 74, amountWidth: 62 },
  { titleWidth: 98, metaWidth: 70, amountWidth: 58 },
];

export const BROWSE_SKELETON_ROWS: readonly SkeletonRowSpec[] = [
  { titleWidth: 118, metaWidth: 82, amountWidth: 68 },
  { titleWidth: 92, metaWidth: 78, amountWidth: 64 },
  { titleWidth: 106, metaWidth: 72, amountWidth: 58 },
  { titleWidth: 84, metaWidth: 76, amountWidth: 60 },
];

export const ACCOUNT_SKELETON_ROWS: readonly SkeletonRowSpec[] = [
  { titleWidth: 92, metaWidth: 54, amountWidth: 76 },
  { titleWidth: 70, metaWidth: 48, amountWidth: 68 },
  { titleWidth: 102, metaWidth: 52, amountWidth: 70 },
  { titleWidth: 80, metaWidth: 50, amountWidth: 64 },
];
