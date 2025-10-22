#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔧 Исправление импортов: @/ → относительные пути\n');

let totalFiles = 0;
let fixedFiles = 0;

function getRelativePath(from, to) {
  const fromDir = path.dirname(from);
  let relativePath = path.relative(fromDir, to);

  if (!relativePath.startsWith('.')) {
    relativePath = './' + relativePath;
  }

  // Убираем расширения .ts/.tsx из путей
  relativePath = relativePath.replace(/\.(ts|tsx)$/, '');

  return relativePath;
}

function fixImportsInFile(filePath, srcDir) {
  const content = fs.readFileSync(filePath, 'utf8');
  let modified = content;
  let hasChanges = false;

  // Регулярка для поиска импортов с @/
  const importRegex = /from\s+['"]@\/(components|lib|hooks)\/([^'"]+)['"]/g;

  modified = content.replace(importRegex, (match, folder, importPath) => {
    hasChanges = true;

    // Вычисляем относительный путь
    const targetPath = path.join(srcDir, folder, importPath);
    const relativePath = getRelativePath(filePath, targetPath);

    return `from '${relativePath}'`;
  });

  if (hasChanges) {
    fs.writeFileSync(filePath, modified, 'utf8');
    console.log(`✅ ${path.relative(process.cwd(), filePath)}`);
    fixedFiles++;
  }

  totalFiles++;
}

function walkDirectory(dir, srcDir) {
  const files = fs.readdirSync(dir);

  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      if (!file.startsWith('.') && file !== 'node_modules') {
        walkDirectory(filePath, srcDir);
      }
    } else if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.js') || file.endsWith('.jsx')) {
      fixImportsInFile(filePath, srcDir);
    }
  }
}

// Главная функция
const projectRoot = path.join(__dirname, '..');
const srcDir = path.join(projectRoot, 'src');

console.log(`📁 Сканирование: ${srcDir}\n`);

if (!fs.existsSync(srcDir)) {
  console.error('❌ Папка src/ не найдена!');
  process.exit(1);
}

walkDirectory(srcDir, srcDir);

console.log('\n📊 Статистика:');
console.log(`   Всего файлов: ${totalFiles}`);
console.log(`   Исправлено: ${fixedFiles}`);

if (fixedFiles > 0) {
  console.log('\n✅ Импорты успешно исправлены!');
} else {
  console.log('\n✅ Все импорты уже относительные!');
}
