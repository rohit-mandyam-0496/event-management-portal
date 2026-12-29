const { Category } = require("../models");

const findAll = () =>
  Category.findAll({
    attributes: ["id", "name", "parentId"],
    order: [["name", "ASC"]],
    raw: true,
  });

/** Builds the nested tree from one flat query (O(n)). */
function buildTree(rows) {
  const byId = new Map(rows.map((row) => [row.id, { ...row, children: [] }]));
  const roots = [];
  for (const node of byId.values()) {
    (byId.get(node.parentId)?.children ?? roots).push(node);
  }
  return roots;
}

/** Map of category id -> "Parent / Child" breadcrumb. */
function buildPaths(rows) {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const paths = new Map();
  const pathOf = (row) => {
    if (!paths.has(row.id)) {
      const parent = byId.get(row.parentId);
      paths.set(row.id, parent ? `${pathOf(parent)} / ${row.name}` : row.name);
    }
    return paths.get(row.id);
  };
  rows.forEach(pathOf);
  return paths;
}

/** The category and all of its descendants, so filtering "Technology" includes "React". */
function subtreeIds(rows, rootId) {
  const children = new Map();
  for (const { id, parentId } of rows) {
    if (!children.has(parentId)) children.set(parentId, []);
    children.get(parentId).push(id);
  }
  const ids = [rootId];
  for (let i = 0; i < ids.length; i += 1) {
    ids.push(...(children.get(ids[i]) ?? []));
  }
  return ids;
}

module.exports = { findAll, buildTree, buildPaths, subtreeIds };
