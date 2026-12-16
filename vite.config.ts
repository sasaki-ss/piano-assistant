import { defineConfig } from 'vite';

// GitHub Pages のプロジェクトサイトは /<リポジトリ名>/ 配下で配信されるため、相対パスで出力する
export default defineConfig({
  base: './',
});
