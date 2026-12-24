
import AccessPanel from "./AccessPanel";

// Default Bell-LaPadula partial-order graph
const BLP_GRAPH = {
    "Top Secret": ["Secret"],
    Secret: ["Confidential-A", "Confidential-B"],
    "Confidential-A": ["Unclassified"],
    "Confidential-B": ["Unclassified"],
    Unclassified: [],
};

const DEFAULT_ENTITIES = [
    { id: 1, name: "Alice", type: "subject", level: "Top Secret" },
    { id: 2, name: "Bob", type: "subject", level: "Secret" },
    { id: 3, name: "Eve", type: "subject", level: "Unclassified" },
    { id: 4, name: "Carol", type: "subject", level: "Confidential-A" },
    { id: 5, name: "Dave", type: "subject", level: "Confidential-B" },
    { id: 6, name: "TS_Report", type: "object", level: "Top Secret" },
    { id: 7, name: "Memo_A", type: "object", level: "Confidential-A" },
    { id: 8, name: "Memo_B", type: "object", level: "Confidential-B" },
    { id: 9, name: "Public", type: "object", level: "Unclassified" },
];

// Find the root and leaf levels of a custom graph
function getGraphEndpoints(graph) {
    const levels = Object.keys(graph);

    const childLevels = new Set(
        Object.values(graph).flat()
    );

    const rootLevels = levels.filter(
        (level) => !childLevels.has(level)
    );

    const leafLevels = levels.filter(
        (level) => graph[level].length === 0
    );

    return {
        root: rootLevels[0] || levels[0],
        leaf: leafLevels[0] || levels[levels.length - 1],
    };
}

export default function BLPPanel({ customGraph }) {
    const useCustomGraph =
        customGraph?.model === "blp" &&
        customGraph?.graph &&
        Object.keys(customGraph.graph).length > 0;

    const graph = useCustomGraph
        ? customGraph.graph
        : BLP_GRAPH;

    const graphLevels = Object.keys(graph);

    const { root, leaf } = getGraphEndpoints(graph);

    // Keep existing entity levels when they exist in the selected graph.
    // Otherwise, use a valid root or leaf level.
    const entities = DEFAULT_ENTITIES.map((entity) => {
        const levelExists = graphLevels.includes(entity.level);

        return {
            ...entity,
            level: levelExists
                ? entity.level
                : entity.type === "subject"
                    ? root
                    : leaf,
        };
    });

    return (
        <AccessPanel
            model="blp"
            title="Bell-LaPadula Lattice"
            description={
                useCustomGraph
                    ? "Using your custom Bell-LaPadula security hierarchy."
                    : "Partial-order confidentiality lattice. Branches under Secret demonstrate partial ordering — Carol and Dave are incomparable, but both dominate Unclassified."
            }
            graph={graph}
            defaultEntities={entities}
            accent="blue"
            rulesConfig={[
                ["no_read_up", "No read-up (simple security)"],
                ["no_write_down", "No write-down (★-property)"],
            ]}
            rulesDescription={{
                title: "Bell-LaPadula rules",
                body: "No read-up: subject can read only if it dominates the object. No write-down: subject can write only if the object dominates it.",
                badge: "Confidentiality model",
            }}
        />
    );
}
