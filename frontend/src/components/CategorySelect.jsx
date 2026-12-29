import { flattenTree } from "../hooks.js";

export default function CategorySelect({ tree, placeholder, ...props }) {
  return (
    <select {...props}>
      <option value="">{placeholder}</option>
      {flattenTree(tree).map((c) => (
        <option
          key={c.id}
          value={c.id}
        >{`${"\u00a0\u00a0\u00a0".repeat(c.depth)}${c.name}`}</option>
      ))}
    </select>
  );
}
