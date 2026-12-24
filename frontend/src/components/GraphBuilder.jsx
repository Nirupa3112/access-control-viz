
import { useCallback, useState } from "react";
import {
    ReactFlow,
    Background,
    Controls,
    MiniMap,
    addEdge,
    useNodesState,
    useEdgesState,
    MarkerType,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

export default function GraphBuilder({ onSave }) {
    const [model, setModel] = useState("blp");

    const [nodes, setNodes, onNodesChange] = useNodesState([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState([]);

    const [newNodeName, setNewNodeName] = useState("");

    const [selectedNodeId, setSelectedNodeId] = useState("");
    const [renameValue, setRenameValue] = useState("");

    const [message, setMessage] = useState("");
    const [savedGraph, setSavedGraph] = useState(null);

    // Check whether a path exists between two nodes.
    function hasPath(start, target, edgeList) {
        const visited = new Set();

        function dfs(current) {
            if (current === target) return true;
            if (visited.has(current)) return false;

            visited.add(current);

            const children = edgeList
                .filter((edge) => edge.source === current)
                .map((edge) => edge.target);

            return children.some(dfs);
        }

        return dfs(start);
    }

    // Add a new security class.
    function addNode() {
        const name = newNodeName.trim();

        if (!name) {
            setMessage("Please enter a security class name.");
            return;
        }

        const duplicate = nodes.some(
            (node) =>
                node.data.label.toLowerCase() === name.toLowerCase()
        );

        if (duplicate) {
            setMessage("This security class already exists.");
            return;
        }

        const id = `level-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2, 7)}`;

        const newNode = {
            id,
            position: {
                x: 150 + (nodes.length % 3) * 220,
                y: 100 + Math.floor(nodes.length / 3) * 150,
            },
            data: { label: name },
            style: {
                background: "#312e81",
                color: "#ffffff",
                border: "1px solid #818cf8",
                borderRadius: "10px",
                padding: "12px 20px",
                width: 160,
                textAlign: "center",
                fontWeight: 600,
            },
        };

        setNodes((current) => [...current, newNode]);

        setNewNodeName("");
        setMessage("Security class added successfully.");
        setSavedGraph(null);
    }

    // Rename an existing security class.
    function renameNode() {
        const name = renameValue.trim();

        if (!selectedNodeId) {
            setMessage("Please select a security class to rename.");
            return;
        }

        if (!name) {
            setMessage("Please enter the new security class name.");
            return;
        }

        const selectedNode = nodes.find(
            (node) => node.id === selectedNodeId
        );

        if (!selectedNode) {
            setMessage("Selected security class was not found.");
            return;
        }

        const duplicate = nodes.some(
            (node) =>
                node.id !== selectedNodeId &&
                node.data.label.toLowerCase() === name.toLowerCase()
        );

        if (duplicate) {
            setMessage("Another security class already has this name.");
            return;
        }

        setNodes((current) =>
            current.map((node) =>
                node.id === selectedNodeId
                    ? {
                        ...node,
                        data: {
                            ...node.data,
                            label: name,
                        },
                    }
                    : node
            )
        );

        setRenameValue("");
        setMessage(`Security class renamed to "${name}".`);
        setSavedGraph(null);
    }

    // Delete a security class and its connected edges.
    function deleteNode() {
        if (!selectedNodeId) {
            setMessage("Please select a security class to delete.");
            return;
        }

        const selectedNode = nodes.find(
            (node) => node.id === selectedNodeId
        );

        if (!selectedNode) {
            setMessage("Selected security class was not found.");
            return;
        }

        const confirmed = window.confirm(
            `Delete "${selectedNode.data.label}" and all its connections?`
        );

        if (!confirmed) return;

        setNodes((current) =>
            current.filter((node) => node.id !== selectedNodeId)
        );

        setEdges((current) =>
            current.filter(
                (edge) =>
                    edge.source !== selectedNodeId &&
                    edge.target !== selectedNodeId
            )
        );

        setSelectedNodeId("");
        setRenameValue("");
        setMessage(
            `Security class "${selectedNode.data.label}" deleted. Its connections were also removed.`
        );

        setSavedGraph(null);
    }

    // Connect two security classes.
    const onConnect = useCallback(
        (connection) => {
            const { source, target } = connection;

            if (source === target) {
                setMessage("A node cannot connect to itself.");
                return;
            }

            const duplicate = edges.some(
                (edge) =>
                    edge.source === source &&
                    edge.target === target
            );

            if (duplicate) {
                setMessage("This connection already exists.");
                return;
            }

            if (hasPath(target, source, edges)) {
                setMessage(
                    "Invalid connection: cycles are not allowed."
                );
                return;
            }

            setEdges((current) =>
                addEdge(
                    {
                        ...connection,
                        type: "smoothstep",
                        markerEnd: {
                            type: MarkerType.ArrowClosed,
                            color: "#94a3b8",
                        },
                        style: {
                            stroke: "#94a3b8",
                            strokeWidth: 2,
                        },
                    },
                    current
                )
            );

            setMessage("");
            setSavedGraph(null);
        },
        [edges, setEdges]
    );

    // Convert React Flow nodes and edges into adjacency-list format.
    function buildGraph() {
        const graph = {};

        nodes.forEach((node) => {
            graph[node.data.label] = [];
        });

        edges.forEach((edge) => {
            const sourceNode = nodes.find(
                (node) => node.id === edge.source
            );

            const targetNode = nodes.find(
                (node) => node.id === edge.target
            );

            if (sourceNode && targetNode) {
                graph[sourceNode.data.label].push(
                    targetNode.data.label
                );
            }
        });

        return graph;
    }

    // Validate and save the graph.
    function saveGraph() {
        if (nodes.length < 2) {
            setMessage("Add at least two security classes.");
            return;
        }

        if (edges.length === 0) {
            setMessage("Connect at least two security classes.");
            return;
        }

        const graph = buildGraph();

        const result = {
            model,
            graph,
            levels: nodes.map((node) => ({
                id: node.id,
                name: node.data.label,
            })),
        };

        setSavedGraph(result);
        setMessage("Graph saved successfully!");

        if (onSave) {
            onSave(result);
        }
    }

    // Get the selected node's current name.
    const selectedNode = nodes.find(
        (node) => node.id === selectedNodeId
    );

    return (
        <div className="space-y-5">

            {/* Page heading */}
            <div>
                <h2 className="text-2xl font-semibold text-white">
                    Custom Security Graph Builder
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                    Design your own security hierarchy using nodes
                    and directed connections.
                </p>
            </div>

            {/* Model selection */}
            <div className="card-padded space-y-3">
                <label className="text-sm text-slate-300">
                    Security Model
                </label>

                <select
                    className="input-field"
                    value={model}
                    onChange={(e) => {
                        setModel(e.target.value);
                        setNodes([]);
                        setEdges([]);
                        setSelectedNodeId("");
                        setRenameValue("");
                        setSavedGraph(null);
                        setMessage(
                            "Model changed. Create a new security graph."
                        );
                    }}
                >
                    <option value="blp">
                        Bell-LaPadula (Confidentiality)
                    </option>

                    <option value="biba">
                        Biba (Integrity)
                    </option>
                </select>
            </div>

            {/* Add security class */}
            <div className="card-padded space-y-3">
                <h3 className="font-semibold text-white">
                    Add Security Class
                </h3>

                <div className="flex gap-2">
                    <input
                        className="input-field"
                        placeholder="e.g. Top Secret"
                        value={newNodeName}
                        onChange={(e) =>
                            setNewNodeName(e.target.value)
                        }
                        onKeyDown={(e) => {
                            if (e.key === "Enter") addNode();
                        }}
                    />

                    <button
                        className="btn-primary shrink-0"
                        onClick={addNode}
                    >
                        + Add Node
                    </button>
                </div>
            </div>

            {/* Manage security classes */}
            <div className="card-padded space-y-3">
                <h3 className="font-semibold text-white">
                    Manage Security Classes
                </h3>

                <p className="text-xs text-slate-400">
                    Select an existing class to rename or delete it.
                </p>

                <select
                    className="input-field"
                    value={selectedNodeId}
                    onChange={(e) => {
                        const id = e.target.value;

                        setSelectedNodeId(id);

                        const node = nodes.find(
                            (item) => item.id === id
                        );

                        setRenameValue(node?.data.label || "");
                        setMessage("");
                    }}
                >
                    <option value="">
                        Select a security class
                    </option>

                    {nodes.map((node) => (
                        <option key={node.id} value={node.id}>
                            {node.data.label}
                        </option>
                    ))}
                </select>

                <input
                    className="input-field"
                    placeholder="Enter new class name"
                    value={renameValue}
                    onChange={(e) =>
                        setRenameValue(e.target.value)
                    }
                    disabled={!selectedNode}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") renameNode();
                    }}
                />

                <div className="grid grid-cols-2 gap-2">
                    <button
                        className="btn-primary"
                        onClick={renameNode}
                        disabled={!selectedNode}
                    >
                        Rename Class
                    </button>

                    <button
                        className="btn-secondary"
                        onClick={deleteNode}
                        disabled={!selectedNode}
                    >
                        Delete Class
                    </button>
                </div>
            </div>

            {/* Graph canvas */}
            <div className="card-padded space-y-3">
                <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-white">
                        Graph Canvas
                    </h3>

                    <span className="text-xs text-slate-400">
                        {nodes.length} nodes · {edges.length} connections
                    </span>
                </div>

                <p className="text-xs text-slate-400">
                    Drag nodes to arrange them. Connect from one
                    node's handle to another. Arrows point downward
                    in the security hierarchy.
                </p>

                <div
                    style={{
                        height: "550px",
                        background: "#0f172a",
                        borderRadius: "12px",
                        border: "1px solid #334155",
                    }}
                >
                    <ReactFlow
                        nodes={nodes}
                        edges={edges}
                        onNodesChange={onNodesChange}
                        onEdgesChange={onEdgesChange}
                        onConnect={onConnect}
                        fitView
                        deleteKeyCode={["Backspace", "Delete"]}
                    >
                        <Background color="#475569" gap={20} />
                        <Controls />

                        <MiniMap
                            nodeColor="#6366f1"
                            maskColor="rgba(15, 23, 42, 0.7)"
                        />
                    </ReactFlow>
                </div>

                <p className="text-xs text-slate-400">
                    You can also select a node or connection on the
                    canvas and press Delete or Backspace.
                </p>

                <button
                    className="btn-primary w-full"
                    onClick={saveGraph}
                >
                    Save Security Graph
                </button>
            </div>

            {/* Validation message */}
            {message && (
                <div
                    className="card-padded text-sm text-indigo-300"
                    role="status"
                >
                    {message}
                </div>
            )}

            {/* Saved graph preview */}
            {savedGraph && (
                <div className="card-padded space-y-3">
                    <h3 className="font-semibold text-white">
                        Saved Graph Representation
                    </h3>

                    <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs text-emerald-300">
                        {JSON.stringify(savedGraph, null, 2)}
                    </pre>
                </div>
            )}
        </div>
    );
}
