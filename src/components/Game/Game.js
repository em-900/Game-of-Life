import React, {
  useRef,
  useState,
  useMemo,
  useCallback,
  useEffect,
} from "react";
import "./Game.css";

const CELL_SIZE = 20;
const WIDTH = 800;
const HEIGHT = 600;

/* Create an empty board */
function makeEmptyBoard(rows, cols) {
  const board = Array.from({ length: rows }, () => Array(cols).fill(false));
  return board;
}

/* Create cells from board */
function makeCells(board, rows, cols) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (board[y][x]) cells.push({ x, y });
    }
  }
  return cells;
}

/**
 * Calculate the number of neighbors at point (x, y)
 * @param {Array<boolean[][]>} board
 * @param {number} x
 * @param {number} y
 */
function calculateNeighbors(board, x, y, rows, cols) {
  let neighbors = 0;
  const dirs = [
    [-1, -1],
    [-1, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
    [1, 0],
    [1, -1],
    [0, -1],
  ];
  for (let i = 0; i < dirs.length; i++) {
    const [dy, dx] = dirs[i];
    const y1 = y + dy;
    const x1 = x + dx;
    if (x1 >= 0 && x1 < cols && y1 >= 0 && y1 < rows && board[y1][x1]) {
      neighbors++;
    }
  }
  return neighbors;
}

function Cell({ x, y }) {
  return (
    <div
      className="Cell"
      style={{
        left: `${CELL_SIZE * x + 1}px`,
        top: `${CELL_SIZE * y + 1}px`,
        width: `${CELL_SIZE - 1}px`,
        height: `${CELL_SIZE - 1}px`,
        position: "absolute",
        background: "#ccc",
      }}
    />
  );
}

export default function Game() {
  const rows = useMemo(() => Math.floor(HEIGHT / CELL_SIZE), []);
  const cols = useMemo(() => Math.floor(WIDTH / CELL_SIZE), []);

  // DOM ref and mutable board data
  const boardRef = useRef(null);
  const board = useRef(makeEmptyBoard(rows, cols));
  const timeoutRef = useRef(null);

  // React state
  const [cells, setCells] = useState(() =>
    makeCells(board.current, rows, cols)
  );
  const [isRunning, setIsRunning] = useState(false);
  const [interval, setIntervalValue] = useState(100);

  // keep latest isRunning in a ref for the timer chain
  const isRunningRef = useRef(isRunning);
  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  // Click-to-toggle (uses element rect to compute offsets)
  const handleClick = useCallback(
    (event) => {
      const el = boardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = Math.floor((event.clientX - rect.left) / CELL_SIZE);
      const y = Math.floor((event.clientY - rect.top) / CELL_SIZE);
      if (x >= 0 && x < cols && y >= 0 && y < rows) {
        board.current[y][x] = !board.current[y][x];
        setCells(makeCells(board.current, rows, cols));
      }
    },
    [rows, cols]
  );

  // One iteration of Game of Life + schedule the next tick
  const runIteration = useCallback(() => {
    const next = makeEmptyBoard(rows, cols);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const alive = board.current[y][x];
        const n = calculateNeighbors(board.current, x, y, rows, cols);
        next[y][x] = alive ? n === 2 || n === 3 : n === 3;
      }
    }
    board.current = next;
    setCells(makeCells(board.current, rows, cols));

    // chain another tick if still running
    timeoutRef.current = window.setTimeout(() => {
      if (!isRunningRef.current) return;
      runIteration();
    }, interval);
  }, [rows, cols, interval]);

  // Controls
  const runGame = () => {
    if (isRunningRef.current) return;
    setIsRunning(true);
    runIteration();
  };

  const stopGame = () => {
    setIsRunning(false);
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const handleIntervalChange = (e) => setIntervalValue(Number(e.target.value));

  const handleClear = () => {
    board.current = makeEmptyBoard(rows, cols);
    setCells(makeCells(board.current, rows, cols));
  };

  const handleRandom = () => {
    const next = makeEmptyBoard(rows, cols);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        next[y][x] = Math.random() >= 0.5;
      }
    }
    board.current = next;
    setCells(makeCells(board.current, rows, cols));
  };

  // cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const [palette, setPalette] = useState("pink");

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("theme-pink", "theme-neonblue", "theme-lime");
    root.classList.add(`theme-${palette}`);
  }, [palette]);

  return (
    <div>
      <div
        ref={boardRef}
        className="Board"
        style={{
          width: WIDTH,
          height: HEIGHT,
          backgroundSize: `${CELL_SIZE}px ${CELL_SIZE}px`,
          position: "relative", // ensure absolute Cell children are anchored
        }}
        onClick={handleClick}
      >
        {cells.map((cell) => (
          <Cell x={cell.x} y={cell.y} key={`${cell.x},${cell.y}`} />
        ))}
      </div>

      <div className="controls" style={{ marginTop: 12 }}>
        <span className="label">Update every </span>
        <input
          value={interval}
          onChange={handleIntervalChange}
          type="number"
          style={{ width: 70 }}
        />{" "}
        <span className="label">msec </span>
        {isRunning ? (
          <button
            className="button"
            onClick={stopGame}
            style={{ marginLeft: 8 }}
          >
            Stop
          </button>
        ) : (
          <button
            className="button"
            onClick={runGame}
            style={{ marginLeft: 8 }}
          >
            Run
          </button>
        )}
        <button
          className="button"
          onClick={handleRandom}
          style={{ marginLeft: 8 }}
        >
          Random
        </button>
        <button
          className="button"
          onClick={handleClear}
          style={{ marginLeft: 8 }}
        >
          Clear
        </button>
        <div className="palette-controls" onClick={(e) => e.stopPropagation()}>
          <span className="hint">Palette: </span>
          <button
            className={`button pill ${palette === "pink" ? "active" : ""}`}
            onClick={() => setPalette("pink")}
          >
            Pink
          </button>
          <button
            className={`button pill ${palette === "neonblue" ? "active" : ""}`}
            onClick={() => setPalette("neonblue")}
          >
            Neon Blue
          </button>
          <button
            className={`button pill ${palette === "lime" ? "active" : ""}`}
            onClick={() => setPalette("lime")}
          >
            Lime
          </button>
        </div>
      </div>
    </div>
  );
}
