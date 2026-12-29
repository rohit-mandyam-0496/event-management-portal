import { useState } from "react";
import { api } from "../api/client.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { useFetch } from "../hooks.js";

function AddForm({ parentId = null, label, onDone, onCancel }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError("Name must be at least 2 characters");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api("/categories", { method: "POST", body: { name, parentId } });
      setName("");
      onDone();
    } catch (failure) {
      setError(failure.fields?.name ?? failure.message);
    }
    setBusy(false);
  };

  return (
    <form className="inline-form" onSubmit={submit}>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={label}
        aria-label={label}
        maxLength={80}
      />
      <button type="submit" disabled={busy}>
        Add
      </button>
      {onCancel && (
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
      )}
      {error && (
        <small className="field-error" role="alert">
          {error}
        </small>
      )}
    </form>
  );
}

function Node({ node, onChanged, onDelete }) {
  const [adding, setAdding] = useState(false);
  return (
    <li>
      <div className="node">
        <span>{node.name}</span>
        <button type="button" className="link" onClick={() => setAdding(true)}>
          Add sub-category
        </button>
        {node.children.length === 0 && (
          <button
            type="button"
            className="link danger-text"
            onClick={() => onDelete(node)}
          >
            Delete
          </button>
        )}
      </div>
      {adding && (
        <AddForm
          parentId={node.id}
          label={`New category inside ${node.name}`}
          onDone={() => {
            setAdding(false);
            onChanged();
          }}
          onCancel={() => setAdding(false)}
        />
      )}
      {node.children.length > 0 && (
        <ul>
          {node.children.map((child) => (
            <Node
              key={child.id}
              node={child}
              onChanged={onChanged}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function AdminCategories() {
  const categories = useFetch("/categories");
  const [target, setTarget] = useState(null);

  const remove = async () => {
    await api(`/categories/${target.id}`, { method: "DELETE" });
    setTarget(null);
    categories.reload();
  };

  return (
    <>
      <div className="page-head">
        <h1>Categories</h1>
      </div>
      <div className="card tree">
        <AddForm label="New top-level category" onDone={categories.reload} />
        {categories.error && <p className="alert error">{categories.error}</p>}
        <ul>
          {categories.body?.data.map((node) => (
            <Node
              key={node.id}
              node={node}
              onChanged={categories.reload}
              onDelete={setTarget}
            />
          ))}
        </ul>
      </div>
      {target && (
        <ConfirmDialog
          title="Delete category?"
          confirmLabel="Delete"
          onConfirm={remove}
          onCancel={() => setTarget(null)}
        >
          <p>
            “{target.name}” will be deleted. Categories used by events cannot be
            removed.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
