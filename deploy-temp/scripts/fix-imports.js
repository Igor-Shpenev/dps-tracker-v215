#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔧 Fixing imports from @/ to relative paths...\n');

const srcDir = path.join(__dirname, '..', 'src');

// Function to convert @/ import to relative path
function convertImport(filePath, importPath) {
  if (!importPath.startsWith('@/')) {
    return importPath;
  }

  const fileDir = path.dirname(filePath);
  const targetPath = importPath.replace('@/', 'src/');
  const absoluteTargetPath = path.join(__dirname, '..', targetPath);

  let relativePath = path.relative(fileDir, absoluteTargetPath);

  // Ensure the path starts with ./ or ../
  if (!relativePath.startsWith('.')) {
    relativePath = './' + relativePath;
  }

  // Convert Windows paths to Unix paths
  relativePath = relativePath.replace(/\\/g, '/');

  return relativePath;
}

// Function to process a file
function processFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  let modified = false;

  // Replace @/ imports with relative paths
  const newContent = content.replace(
    /from ['"]@\/([^'"]+)['"]/g,
    (match, importPath) => {
      modified = true;
      const relativePath = convertImport(filePath, '@/' + importPath);
      return `from '${relativePath}'`;
    }
  ).replace(
    /import\(['"]@\/([^'"]+)['"]\)/g,
    (match, importPath) => {
      modified = true;
      const relativePath = convertImport(filePath, '@/' + importPath);
      return `import('${relativePath}')`;
    }
  );

  if (modified) {
    fs.writeFileSync(filePath, newContent, 'utf8');
    console.log(`✅ Fixed: ${path.relative(process.cwd(), filePath)}`);
    return 1;
  }

  return 0;
}

// Function to walk directory recursively
function walkDir(dir) {
  let filesProcessed = 0;

  const files = fs.readdirSync(dir);

  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      if (file !== 'node_modules' && file !== '.next' && file !== 'dist') {
        filesProcessed += walkDir(filePath);
      }
    } else if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.js') || file.endsWith('.jsx')) {
      filesProcessed += processFile(filePath);
    }
  }

  return filesProcessed;
}

// Start processing
const startTime = Date.now();
const filesModified = walkDir(srcDir);
const endTime = Date.now();

console.log(`\n✨ Done! Modified ${filesModified} files in ${endTime - startTime}ms`);
