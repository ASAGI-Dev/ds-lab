import type {
  StepFrame,
  StepHighlights,
  StepPhase,
} from "../../core/engine/types";
import {
  formatTreeOp,
  type RotationCue,
  type TreeMode,
  type TreeNodeSnapshot,
  type TreeOp,
  type TreeState,
} from "./types";

interface MutableNode {
  id: string;
  value: number;
  left: MutableNode | null;
  right: MutableNode | null;
  height: number;
}

function getHeight(node: MutableNode | null): number {
  return node ? node.height : 0;
}

function getBalanceFactor(node: MutableNode | null): number {
  return node ? getHeight(node.left) - getHeight(node.right) : 0;
}

function updateHeight(node: MutableNode): void {
  node.height = 1 + Math.max(getHeight(node.left), getHeight(node.right));
}

function recomputeAllHeights(node: MutableNode | null): number {
  if (!node) return 0;
  const lh = recomputeAllHeights(node.left);
  const rh = recomputeAllHeights(node.right);
  node.height = 1 + Math.max(lh, rh);
  return node.height;
}

function countNodes(node: MutableNode | null): number {
  if (!node) return 0;
  return 1 + countNodes(node.left) + countNodes(node.right);
}

function snapshotTree(
  mode: TreeMode,
  root: MutableNode | null,
  rotationCue: RotationCue | null = null,
): TreeState {
  recomputeAllHeights(root);
  const nodes: Record<string, TreeNodeSnapshot> = {};

  function visit(node: MutableNode | null): void {
    if (!node) return;
    nodes[node.id] = {
      id: node.id,
      value: node.value,
      leftId: node.left ? node.left.id : null,
      rightId: node.right ? node.right.id : null,
      height: node.height,
      balanceFactor: getBalanceFactor(node),
    };
    visit(node.left);
    visit(node.right);
  }

  visit(root);

  return {
    mode,
    rootId: root ? root.id : null,
    nodes,
    rotationCue,
  };
}

function rotateRight(y: MutableNode): MutableNode {
  const x = y.left;
  if (!x) return y;
  const t2 = x.right;
  x.right = y;
  y.left = t2;
  updateHeight(y);
  updateHeight(x);
  return x;
}

function rotateLeft(x: MutableNode): MutableNode {
  const y = x.right;
  if (!y) return x;
  const t2 = y.left;
  y.left = x;
  x.right = t2;
  updateHeight(x);
  updateHeight(y);
  return y;
}

function formatBf(bf: number): string {
  return bf > 0 ? `+${bf}` : `${bf}`;
}

/**
 * Pure deterministic step generator for BST and AVL trees.
 * Consumes a sequence of operations and produces an immutable timeline
 * of StepFrame<TreeState> snapshots ready for time-travel playback.
 */
export function runTreeOperations(
  mode: TreeMode,
  ops: readonly TreeOp[],
): StepFrame<TreeState>[] {
  let root: MutableNode | null = null;
  let nextId = 1;
  let comparisons = 0;
  let rotations = 0;

  const frames: StepFrame<TreeState>[] = [];

  const emit = (
    opIndex: number,
    opLabel: string,
    phase: StepPhase,
    caption: string,
    highlights: StepHighlights = {},
    rotationCue: RotationCue | null = null,
    hint?: string,
  ): void => {
    const state = snapshotTree(mode, root, rotationCue);
    frames.push({
      index: frames.length,
      opIndex,
      opLabel,
      phase,
      caption,
      hint,
      state,
      highlights,
      metrics: {
        comparisons,
        rotations,
        height: getHeight(root),
        nodeCount: countNodes(root),
      },
    });
  };

  // Frame 0: initial empty state
  emit(
    0,
    "Initial",
    "idle",
    mode === "avl"
      ? "Empty AVL tree. Insert a value or run a preset to watch live self-balancing."
      : "Empty Binary Search Tree. Insert a value or run a preset to compare growth.",
  );

  const replaceChild = (
    parent: MutableNode | null,
    oldChild: MutableNode,
    newChild: MutableNode | null,
  ): void => {
    if (!parent) {
      root = newChild;
    } else if (parent.left === oldChild) {
      parent.left = newChild;
    } else if (parent.right === oldChild) {
      parent.right = newChild;
    }
  };

  const rebalancePath = (
    ancestors: MutableNode[],
    opIndex: number,
    opLabel: string,
  ): void => {
    if (mode !== "avl") return;

    // Walk bottom-up from deepest affected node toward root
    for (let i = ancestors.length - 1; i >= 0; i--) {
      const node = ancestors[i];
      const parent = i > 0 ? ancestors[i - 1] : null;
      recomputeAllHeights(root);
      const bf = getBalanceFactor(node);

      if (bf > 1 && node.left) {
        const leftChild = node.left;
        const leftBf = getBalanceFactor(leftChild);

        if (leftBf >= 0) {
          // LL case -> single right rotation
          emit(
            opIndex,
            opLabel,
            "imbalance",
            `Node ${node.value} is left-heavy (BF = ${formatBf(bf)}). Triggering LL Right Rotation.`,
            {
              pivotIds: [node.id, leftChild.id],
              dangerIds: [node.id],
            },
            {
              pivotId: node.id,
              childId: leftChild.id,
              direction: "right",
              kind: "LL",
              label: "LL → Right Rotate",
            },
          );

          const newSubroot = rotateRight(node);
          replaceChild(parent, node, newSubroot);
          ancestors[i] = newSubroot;
          rotations += 1;

          emit(
            opIndex,
            opLabel,
            "rotate-ll",
            `Right-rotated around ${node.value}: ${newSubroot.value} rises as subtree root.`,
            {
              pivotIds: [newSubroot.id, node.id],
              successIds: [newSubroot.id],
            },
          );
        } else if (leftChild.right) {
          // LR case -> left rotate leftChild, then right rotate node
          const grandChild = leftChild.right;
          emit(
            opIndex,
            opLabel,
            "imbalance",
            `Node ${node.value} is left-heavy (BF = ${formatBf(bf)}) with a right-leaning child ${leftChild.value}. LR Double Rotation needed.`,
            {
              pivotIds: [node.id, leftChild.id, grandChild.id],
              dangerIds: [node.id],
            },
            {
              pivotId: leftChild.id,
              childId: grandChild.id,
              direction: "left",
              kind: "LR",
              label: "LR (1/2) → Left Rotate",
            },
          );

          const rotatedLeftChild = rotateLeft(leftChild);
          node.left = rotatedLeftChild;
          rotations += 1;

          emit(
            opIndex,
            opLabel,
            "rotate-lr",
            `LR Step 1/2: Left-rotated ${leftChild.value} so ${rotatedLeftChild.value} straightens the branch.`,
            {
              pivotIds: [node.id, rotatedLeftChild.id],
            },
            {
              pivotId: node.id,
              childId: rotatedLeftChild.id,
              direction: "right",
              kind: "LR",
              label: "LR (2/2) → Right Rotate",
            },
          );

          const newSubroot = rotateRight(node);
          replaceChild(parent, node, newSubroot);
          ancestors[i] = newSubroot;
          rotations += 1;

          emit(
            opIndex,
            opLabel,
            "rotate-lr",
            `LR Step 2/2: Right-rotated around ${node.value} — ${newSubroot.value} balances the subtree.`,
            {
              pivotIds: [newSubroot.id, node.id, leftChild.id],
              successIds: [newSubroot.id],
            },
          );
        }
      } else if (bf < -1 && node.right) {
        const rightChild = node.right;
        const rightBf = getBalanceFactor(rightChild);

        if (rightBf <= 0) {
          // RR case -> single left rotation
          emit(
            opIndex,
            opLabel,
            "imbalance",
            `Node ${node.value} is right-heavy (BF = ${formatBf(bf)}). Triggering RR Left Rotation.`,
            {
              pivotIds: [node.id, rightChild.id],
              dangerIds: [node.id],
            },
            {
              pivotId: node.id,
              childId: rightChild.id,
              direction: "left",
              kind: "RR",
              label: "RR → Left Rotate",
            },
          );

          const newSubroot = rotateLeft(node);
          replaceChild(parent, node, newSubroot);
          ancestors[i] = newSubroot;
          rotations += 1;

          emit(
            opIndex,
            opLabel,
            "rotate-rr",
            `Left-rotated around ${node.value}: ${newSubroot.value} rises as subtree root.`,
            {
              pivotIds: [newSubroot.id, node.id],
              successIds: [newSubroot.id],
            },
          );
        } else if (rightChild.left) {
          // RL case -> right rotate rightChild, then left rotate node
          const grandChild = rightChild.left;
          emit(
            opIndex,
            opLabel,
            "imbalance",
            `Node ${node.value} is right-heavy (BF = ${formatBf(bf)}) with a left-leaning child ${rightChild.value}. RL Double Rotation needed.`,
            {
              pivotIds: [node.id, rightChild.id, grandChild.id],
              dangerIds: [node.id],
            },
            {
              pivotId: rightChild.id,
              childId: grandChild.id,
              direction: "right",
              kind: "RL",
              label: "RL (1/2) → Right Rotate",
            },
          );

          const rotatedRightChild = rotateRight(rightChild);
          node.right = rotatedRightChild;
          rotations += 1;

          emit(
            opIndex,
            opLabel,
            "rotate-rl",
            `RL Step 1/2: Right-rotated ${rightChild.value} so ${rotatedRightChild.value} straightens the branch.`,
            {
              pivotIds: [node.id, rotatedRightChild.id],
            },
            {
              pivotId: node.id,
              childId: rotatedRightChild.id,
              direction: "left",
              kind: "RL",
              label: "RL (2/2) → Left Rotate",
            },
          );

          const newSubroot = rotateLeft(node);
          replaceChild(parent, node, newSubroot);
          ancestors[i] = newSubroot;
          rotations += 1;

          emit(
            opIndex,
            opLabel,
            "rotate-rl",
            `RL Step 2/2: Left-rotated around ${node.value} — ${newSubroot.value} balances the subtree.`,
            {
              pivotIds: [newSubroot.id, node.id, rightChild.id],
              successIds: [newSubroot.id],
            },
          );
        }
      }
    }
  };

  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    const opIndex = i + 1;
    const opLabel = formatTreeOp(op);

    if (op.type === "insert") {
      if (!root) {
        const created: MutableNode = {
          id: `n-${nextId++}`,
          value: op.value,
          left: null,
          right: null,
          height: 1,
        };
        root = created;
        emit(
          opIndex,
          opLabel,
          "insert",
          `Inserted ${op.value} as the root node.`,
          { successIds: [created.id] },
        );
        continue;
      }

      const path: MutableNode[] = [];
      let curr: MutableNode | null = root;
      let duplicateFound = false;

      while (curr) {
        path.push(curr);
        comparisons += 1;

        if (op.value === curr.value) {
          emit(
            opIndex,
            opLabel,
            "found",
            `${op.value} already exists in the tree — duplicates are skipped.`,
            {
              activeIds: [curr.id],
              pathIds: path.map((n) => n.id),
            },
          );
          duplicateFound = true;
          break;
        }

        const goLeft: boolean = op.value < curr.value;
        emit(
          opIndex,
          opLabel,
          "compare",
          `${op.value} ${goLeft ? "<" : ">"} ${curr.value} → move ${goLeft ? "left" : "right"}.`,
          {
            activeIds: [curr.id],
            pathIds: path.map((n) => n.id),
          },
        );

        const nextChild: MutableNode | null = goLeft ? curr.left : curr.right;
        if (!nextChild) {
          const created: MutableNode = {
            id: `n-${nextId++}`,
            value: op.value,
            left: null,
            right: null,
            height: 1,
          };
          if (goLeft) {
            curr.left = created;
          } else {
            curr.right = created;
          }

          emit(
            opIndex,
            opLabel,
            "insert",
            `Inserted ${op.value} as the ${goLeft ? "left" : "right"} child of ${curr.value}.`,
            {
              successIds: [created.id],
              pathIds: path.map((n) => n.id),
            },
          );

          rebalancePath(path, opIndex, opLabel);
          break;
        }

        curr = nextChild;
      }

      if (duplicateFound) continue;
    } else if (op.type === "search") {
      if (!root) {
        emit(
          opIndex,
          opLabel,
          "not-found",
          `Tree is empty — ${op.value} was not found.`,
        );
        continue;
      }

      const pathIds: string[] = [];
      let curr: MutableNode | null = root;
      let found = false;

      while (curr) {
        pathIds.push(curr.id);
        comparisons += 1;

        if (op.value === curr.value) {
          emit(
            opIndex,
            opLabel,
            "found",
            `Found ${op.value} in ${pathIds.length} ${pathIds.length === 1 ? "step" : "steps"}.`,
            {
              successIds: [curr.id],
              pathIds: [...pathIds],
            },
          );
          found = true;
          break;
        }

        const goLeft: boolean = op.value < curr.value;
        emit(
          opIndex,
          opLabel,
          "compare",
          `${op.value} ${goLeft ? "<" : ">"} ${curr.value} → inspect ${goLeft ? "left" : "right"} subtree.`,
          {
            activeIds: [curr.id],
            pathIds: [...pathIds],
          },
        );
        curr = goLeft ? curr.left : curr.right;
      }

      if (!found) {
        emit(
          opIndex,
          opLabel,
          "not-found",
          `Reached a null branch — ${op.value} is not in the tree.`,
          { pathIds },
        );
      }
    } else if (op.type === "delete") {
      if (!root) {
        emit(
          opIndex,
          opLabel,
          "not-found",
          `Tree is empty — nothing to delete for ${op.value}.`,
        );
        continue;
      }

      const path: MutableNode[] = [];
      let curr: MutableNode | null = root;

      while (curr) {
        comparisons += 1;
        if (op.value === curr.value) {
          emit(
            opIndex,
            opLabel,
            "delete",
            `Located ${op.value} for deletion.`,
            {
              dangerIds: [curr.id],
              pathIds: path.map((n) => n.id),
            },
          );
          break;
        }

        path.push(curr);
        const goLeft: boolean = op.value < curr.value;
        emit(
          opIndex,
          opLabel,
          "compare",
          `Searching for ${op.value}: ${op.value} ${goLeft ? "<" : ">"} ${curr.value} → go ${goLeft ? "left" : "right"}.`,
          {
            activeIds: [curr.id],
            pathIds: path.map((n) => n.id),
          },
        );
        curr = goLeft ? curr.left : curr.right;
      }

      if (!curr) {
        emit(
          opIndex,
          opLabel,
          "not-found",
          `${op.value} was not found — nothing deleted.`,
          { pathIds: path.map((n) => n.id) },
        );
        continue;
      }

      const parent = path.length > 0 ? path[path.length - 1] : null;

      if (!curr.left && !curr.right) {
        // Case 1: Leaf node
        replaceChild(parent, curr, null);
        emit(
          opIndex,
          opLabel,
          "delete",
          `Removed leaf node ${curr.value}.`,
          { pathIds: path.map((n) => n.id) },
        );
        rebalancePath(path, opIndex, opLabel);
      } else if (!curr.left || !curr.right) {
        // Case 2: Single child
        const child = curr.left ?? curr.right;
        replaceChild(parent, curr, child);
        emit(
          opIndex,
          opLabel,
          "delete",
          `Removed ${curr.value} and promoted its single child ${child?.value ?? ""}.`,
          {
            successIds: child ? [child.id] : [],
            pathIds: path.map((n) => n.id),
          },
        );
        rebalancePath(path, opIndex, opLabel);
      } else {
        // Case 3: Two children -> physically splice in-order successor so it glides up cleanly
        const succAncestors: MutableNode[] = [];
        let succParent: MutableNode = curr;
        let succ: MutableNode = curr.right;

        while (succ.left) {
          succAncestors.push(succ);
          succParent = succ;
          succ = succ.left;
        }

        emit(
          opIndex,
          opLabel,
          "traverse",
          `${curr.value} has two children — promoting in-order successor ${succ.value} to replace it.`,
          {
            dangerIds: [curr.id],
            activeIds: [succ.id],
            pathIds: [...path.map((n) => n.id), curr.id, ...succAncestors.map((n) => n.id)],
          },
        );

        let rebalanceChain: MutableNode[];

        if (succParent === curr) {
          succ.left = curr.left;
          replaceChild(parent, curr, succ);
          rebalanceChain = [...path, succ];
        } else {
          succParent.left = succ.right;
          succ.left = curr.left;
          succ.right = curr.right;
          replaceChild(parent, curr, succ);
          // Rebalance bottom-up: deepest modified node is succParent, up through succAncestors, then succ, then path
          rebalanceChain = [...path, succ, ...succAncestors];
        }

        emit(
          opIndex,
          opLabel,
          "delete",
          `Removed ${curr.value}; successor ${succ.value} moved into its place.`,
          {
            successIds: [succ.id],
            pathIds: path.map((n) => n.id),
          },
        );

        rebalancePath(rebalanceChain, opIndex, opLabel);
      }
    }
  }

  return frames;
}
