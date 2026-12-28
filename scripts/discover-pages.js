import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const fields = new Set(["path", "title", "description", "style", "needsForms", "kind", "noindex"]);
const routePattern = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/;

function metadata(source, file) {
  const declarations = source.statements
    .filter((statement) => ts.isVariableStatement(statement) && statement.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword))
    .flatMap((statement) => statement.declarationList.declarations)
    .filter((declaration) => ts.isIdentifier(declaration.name) && declaration.name.text === "page");
  if (declarations.length > 1) throw new Error(`Duplicate page metadata in ${file}`);
  if (!declarations.length) return {};
  let value = declarations[0].initializer;
  while (value && (ts.isAsExpression(value) || ts.isSatisfiesExpression(value))) value = value.expression;
  if (!value || !ts.isObjectLiteralExpression(value)) throw new Error(`Page metadata must be an object literal in ${file}`);
  const result = {};
  for (const property of value.properties) {
    if (!ts.isPropertyAssignment(property) || !(ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))) {
      throw new Error(`Invalid page metadata in ${file}`);
    }
    const key = property.name.text;
    if (!fields.has(key) || Object.hasOwn(result, key)) throw new Error(`Unknown or duplicate page property "${key}" in ${file}`);
    const literal = property.initializer;
    if (ts.isStringLiteral(literal)) result[key] = literal.text;
    else if (literal.kind === ts.SyntaxKind.TrueKeyword) result[key] = true;
    else if (literal.kind === ts.SyntaxKind.FalseKeyword) result[key] = false;
    else throw new Error(`Page property "${key}" must be a string or boolean in ${file}`);
  }
  return result;
}

export function discoverPages(directory = "src/frontend/pages") {
  const pages = [];
  for (const entry of readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isFile() || !entry.name.endsWith(".ts")) continue;
    const name = entry.name.slice(0, -3);
    const file = path.join(directory, entry.name);
    const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    if (source.parseDiagnostics.length) throw new Error(`Invalid TypeScript in ${file}`);
    const tags = source.statements.filter(ts.isClassDeclaration).flatMap((declaration) =>
      (ts.canHaveDecorators(declaration) ? ts.getDecorators(declaration) ?? [] : [])
        .map((decorator) => decorator.expression)
        .filter((expression) => ts.isCallExpression(expression) && ts.isIdentifier(expression.expression)
          && expression.expression.text === "customElement" && expression.arguments.length === 1 && ts.isStringLiteral(expression.arguments[0]))
        .map((expression) => expression.arguments[0].text)
        .filter((tag) => tag.startsWith("dimac-page-")),
    );
    if (!tags.length) continue;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || tags.length !== 1 || tags[0] !== `dimac-page-${name}`) {
      throw new Error(`Page component in ${file} must use the tag dimac-page-${name}`);
    }
    const options = metadata(source, file);
    const url = options.path ?? `/${name}`;
    if (typeof url !== "string" || !routePattern.test(url)) throw new Error(`Invalid page path in ${file}`);
    for (const field of ["title", "description"]) {
      if ((options.kind !== "project-detail" || options[field] !== undefined)
        && (typeof options[field] !== "string" || !options[field].trim())) throw new Error(`Invalid or missing ${field} in ${file}`);
    }
    for (const field of ["needsForms", "noindex"]) {
      if (options[field] !== undefined && typeof options[field] !== "boolean") throw new Error(`Invalid ${field} in ${file}`);
    }
    if (options.style !== undefined && !["pages", "quickscan", "admin", "v11", "v11-home"].includes(options.style)) throw new Error(`Invalid style in ${file}`);
    if (options.kind !== undefined && !["project-detail", "not-found"].includes(options.kind)) throw new Error(`Invalid kind in ${file}`);
    if (options.kind === "project-detail" && url === "/") throw new Error(`Project page path cannot be the site root in ${file}`);
    pages.push({ name, file, url, ...options, style: options.style ?? "pages", needsForms: options.needsForms ?? false });
  }
  const paths = new Set();
  for (const page of pages.filter((page) => !page.kind)) {
    if (paths.has(page.url)) throw new Error(`Duplicate page path: ${page.url}`);
    paths.add(page.url);
  }
  for (const kind of ["project-detail", "not-found"]) {
    if (pages.filter((page) => page.kind === kind).length !== 1) throw new Error(`Expected one ${kind} page`);
  }
  if (!paths.has("/")) throw new Error("Missing home page at /");
  return pages;
}
