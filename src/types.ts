export type PlayerId = string;
export type RoundStatus = 'paused' | 'completed';
export type RoundLength = 9 | 18;
// 次のホールの順番決めに使うスコア。net = ハンデを引いた後, gross = 実際の打数
export type RankingBasis = 'net' | 'gross';

// ─── スコア判定型 ──────────────────────────────────────────────────
// 'eagle' はイーグル以下（アルバトロス・ホールインワン含む）をすべて含む
export type ScoreCategory = 'normal' | 'birdie' | 'eagle';

// ─── プレイヤー種別 ────────────────────────────────────────────────
// 'bogey_kun' は3人モード用の仮想プレイヤー（常にpar+1を打つ）
export type PlayerType = 'real' | 'bogey_kun';

// ─── ハンデ ────────────────────────────────────────────────────────
// strokes: ハンデ方式。毎ホール引く打数（1=Every One, 2=Every Two）
// floor: 上限。ハンデを引いてもこのスコアより良くはならない（'par'=パー, 'bogey'=ボギー）
export type HandicapFloor = 'none' | 'par' | 'bogey';

export interface PlayerHandicap {
  strokes: number;
  floor: HandicapFloor;
}

export interface Player {
  id: PlayerId;
  name: string;
  type?: PlayerType; // 未指定の場合は 'real' とみなす
  handicap?: PlayerHandicap; // 未指定ならハンデなし
  pushUsageCount: {
    front9: number; // OUT (1-9)
    back9: number;  // IN (10-18)
  };
}

export interface PlayerProfile {
  id: string;
  name: string;
  isFavorite: boolean;
  useCount: number;
  lastUsedAt: string;
  ownerId: string;
}

// ─── ゲーム設定 ────────────────────────────────────────────────────
export interface GameSettings {
  matchName: string;
  rate: number;                  // 単位なし（通貨単位を表示しない）
  playerCount: 3 | 4;           // 3人 or 4人
  pushLimit: number;             // 0〜5、デフォルト2（1プレイヤー・1ハーフあたり）
  birdyPushRecovery: boolean;    // バーディーでプッシュ権利+1復活オプション
}

export interface ScoreInput {
  score: number;       // 計算に使うスコア（ハンデ適用後）
  grossScore?: number; // 実際の打数。ハンデを適用したホールのみ記録
  handicap?: PlayerHandicap; // 適用したハンデ（再開時の復元用）
  isBirdie: boolean; // バーディー（パー-1）以上ならtrue（自動判定 or 手動設定）
  isEagle: boolean;  // イーグル（パー-2以下）またはホールインワンならtrue
  pushCount: number; // このホールでプッシュ権を何回行使するか (0 = なし)
}

export interface TeamScoreBreakdown {
  player1Score: number;
  player2Score: number;
  combinedRaw: number;   // min×10+max の連結スコア
  flipped: boolean;      // バーディーフリップが発生したか
  combinedFinal: number; // フリップ後の最終スコア
}

export interface CalculationBreakdown {
  teamA: TeamScoreBreakdown;
  teamB: TeamScoreBreakdown;
  diff: number;
  pushMultiplier: number;      // PushMult = pushCount × 2 (0人=0, 加算式)
  carryOverMultiplier: number; // COMult = COLevel × 2 (引き分け0回=0, 1回=2, 2回=4...)
  eagleMultiplier: number;     // EagleMult = eagleCount × 2
  finalMultiplier: number;     // max(1, PushMult + COMult + EagleMult)
  finalPoints: number;
  isDraw: boolean;
}

export interface HoleResult {
  holeNumber: number; // 1-18
  par: number;
  scores: Record<PlayerId, ScoreInput>;

  // ペア分け情報
  teamA_Ids: [PlayerId, PlayerId];
  teamB_Ids: [PlayerId, PlayerId];

  // 計算用メタデータ
  carryOverMultiplier: number; // このホールに適用されるキャリーオーバー倍率 (通常1)
  isDraw: boolean;

  appliedMultiplier: number;
  pointsResult: Record<PlayerId, number>;
  nextHoleMultiplier: number;
  breakdown: CalculationBreakdown; // 詳細計算内訳

  // ニアピン（ニアピンありのラウンドのパー3のみ）。null = 該当なし（次のパー3に持ち越し）
  nearPinWinnerId?: PlayerId | null;
}

export interface HoleDraft {
  holeNumber: number;
  par: number | null;
  scores: Record<PlayerId, number | undefined>;
  birdieFlags: Record<PlayerId, boolean>; // 未使用。旧バージョンが読む保存データの形を保つために残す
  pushCounts: Record<PlayerId, number>;
  teamAssignments: Record<PlayerId, 'A' | 'B'>;
  nearPinWinnerId?: PlayerId | null; // undefined = 未選択, null = 該当なし
  // 手で変えたか。false なら履歴から毎回求める。undefined は旧バージョンの下書き
  isTeamManual?: boolean;
  isPushManual?: boolean;
  otherDrafts?: HoleDraft[]; // 保存時のみ。表示中以外の入力途中ホール
}

// ─── ホールデータ（新アーキテクチャ用） ───────────────────────────
export interface HoleResultV2 {
  winningSide: 'A' | 'B' | 'draw';
  diff: number;
  pushMult: number;
  coMult: number;
  eagleMult: number;
  multiplier: number;
  points: number;            // diff × multiplier（rate未適用）
  coLevelAfter: number;      // このホール後のCOLevel
  teamAScore: number;        // フリップ後の2桁チームスコア
  teamBScore: number;
}

export interface HoleData {
  holeNumber: number;        // 1〜18
  par: number;               // そのホールのパー（ユーザー入力、デフォルト4）
  scores: Record<PlayerId, number>;               // プレイヤーID → スコア（キャップ前の生スコア）
  scoreCategories: Record<PlayerId, ScoreCategory>; // プレイヤーID → 判定
  pushPlayers: PlayerId[];   // プッシュ宣言したプレイヤーIDリスト
  teamA: PlayerId[];         // チームAのプレイヤーIDリスト（そのホールのローテーション結果）
  teamB: PlayerId[];         // チームBのプレイヤーIDリスト
  soloPlayerId?: PlayerId;   // 3人モード時のソロプレイヤーID（ボギーくんとペア）
  result: HoleResultV2 | null; // 確定後のホール結果
}

export interface RoundResult {
  id: string; // UUID
  cloudId?: string | null; // Supabase rounds.id。未同期ローカル保存時は null
  date: string; // ISO
  name: string; // Match Name
  players: Player[];
  history: HoleResult[];
  finalScores: Record<PlayerId, number>;
  gameStatus: RoundStatus;
  currentHole: number;
  startHole: 1 | 10;
  roundLength: RoundLength;
  settings: GameState['settings'];
  draftHole: HoleDraft | null;
  updatedAt: string;
  ownerId?: string;
  playerRanking: PlayerId[];
}

export interface GameState {
  players: Player[];
  currentHole: number;
  history: HoleResult[];
  gameStatus: 'menu' | 'playing' | 'finished';
  startHole: 1 | 10;
  // 入力途中のホール（ホール番号 → 入力内容）。別のホールへ移動しても残す
  drafts: Record<number, HoleDraft>;
  // 記録済みホールを見に行く前にいた、入力途中のホール。修正後にここへ戻る
  returnHole: number | null;
  activeRoundId: string | null;

  // 設定
  settings: {
    rate: number;               // 単位なし
    maxPushCountPerHalf: number; // デフォルト2（後方互換用、pushLimit と同義）
    language: 'en' | 'ja';
    matchName: string;
    courseName: string;
    playedAt: string;
    memo: string;
    playerCount: 3 | 4;        // 3人 or 4人モード
    roundLength: RoundLength;  // 9ホール or 18ホール
    pushRecoveryOnBirdie: number; // バーディーで復活するプッシュ権利数（0で無効、デフォルト1）
    pushRecoveryOnEagle: number;  // イーグル以下で復活するプッシュ権利数（0で無効、デフォルト2）
    nearPinRate: number;          // ニアピン1回・1人あたりの額（円）。0 = ニアピンなし
    rankingBasis: RankingBasis;   // 順番決めに使うスコア（デフォルト net）
  };

  // Saved Rounds
  savedRounds: RoundResult[];
  playerProfiles: PlayerProfile[];
  pendingCloudSaves: PendingCloudSave[];

  // 次のホールに持ち越されている倍率（初期値1, 引き分け発生で x2, x4...）
  nextHoleMultiplier: number;

  // 現在のP1〜P4順（プレイヤーIDリスト）。毎ホール後に再ランク付けされる。
  playerRanking: PlayerId[];
  // クラウド保存時の Supabase ラウンド ID（ゲスト時は null）
  cloudRoundId: string | null;
}

export interface PendingCloudSave {
  id: string;
  operation: 'upsert' | 'delete';
  userId: string;
  localRoundId: string;
  cloudRoundId?: string | null;
  roundData?: {
    match_name: string;
    rate: number;
    player_count: number;
    player_names: Record<string, string>;
    push_limit: number;
    push_recovery_on_birdie: number;
    push_recovery_on_eagle: number;
    near_pin_rate?: number;
    ranking_basis?: RankingBasis;
    holes: unknown;
    total_points: Record<string, number>;
    status: RoundStatus;
    current_hole: number;
    start_hole: 1 | 10;
    round_length: RoundLength;
    draft_hole: unknown;
    player_ranking: PlayerId[];
    course_name: string;
    played_at: string;
    memo: string;
  };
  createdAt: string;
}

export interface SaveRoundResult {
  localSaved: boolean;
  cloudStatus: 'saved' | 'queued' | 'guest' | 'no-data';
  roundId?: string;
  message?: string;
}

// ─── 新ゲーム状態（新アーキテクチャ用） ──────────────────────────
export interface GameStateV2 {
  settings: GameSettings;
  players: Player[];             // P1〜P4の順（毎ホール再ランク後）
  currentHole: number;           // 1〜18
  coLevel: number;               // 現在のキャリーオーバーレベル（0=なし）
  holes: HoleData[];             // 確定済みホールデータ
  pushUsed: Record<PlayerId, number>;   // プレイヤーID → 使用済みプッシュ回数（ハーフごとリセット）
  pushBonus: Record<PlayerId, number>;  // プレイヤーID → バーディー復活による追加プッシュ権利
  playerRanking: PlayerId[];     // 現在のP1〜P4順（プレイヤーIDリスト）
}
