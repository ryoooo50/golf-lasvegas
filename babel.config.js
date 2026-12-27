module.exports = function (api) {
  api.cache(true);
  return {
    // zustand などが使う import.meta は、Expo が読み込む通常のスクリプトでは構文エラーになるため変換する
    presets: [['babel-preset-expo', { unstable_transformImportMeta: true }]],
  };
};
