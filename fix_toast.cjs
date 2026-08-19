const fs = require('fs');

function repl(file, search, replace) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(search, replace);
  fs.writeFileSync(file, content);
}

repl('src/components/ui/Toast.tsx', /import type \{ Toast as ToastType \} from '\.\.\/\.\.\/types';/, "import type { Toast as ToastType } from '@/store/toastStore';");

// Fix TS7053 indexing by adding `as Record<string, string>`
let toastContent = fs.readFileSync('src/components/ui/Toast.tsx', 'utf8');
toastContent = toastContent.replace(/const colors = \{/, "const colors: Record<string, string> = {");
toastContent = toastContent.replace(/const icons = \{/, "const icons: Record<string, any> = {");
fs.writeFileSync('src/components/ui/Toast.tsx', toastContent);
