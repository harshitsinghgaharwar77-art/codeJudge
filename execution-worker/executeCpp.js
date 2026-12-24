const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

async function executeCpp(filePath, inputFilePath = '', fallbackInput = '') {
  const resolvedPath = path.resolve(filePath);
  const codesDir = path.dirname(resolvedPath);
  const fileName = path.basename(resolvedPath);

  if (!/^[a-zA-Z0-9._-]+$/.test(fileName)) {
    throw new Error(`Invalid source filename: ${fileName}`);
  }

  let inputData = '';
  if (inputFilePath) {
    inputData = await fs.promises.readFile(path.resolve(inputFilePath), 'utf8');
  } else if (fallbackInput !== undefined && fallbackInput !== null) {
    inputData = String(fallbackInput);
  }

  const jobId = path.parse(fileName).name;
  const outFilePath = path.join(codesDir, `${jobId}.out`);
  const hasInput = inputData.length > 0;
  const tempInputFileName = `${jobId}.txt`;
  const tempInputFilePath = path.join(codesDir, tempInputFileName);

  try {
    if (hasInput) {
      await fs.promises.writeFile(tempInputFilePath, inputData, 'utf8');
    }

    const innerCmd = hasInput
      ? `g++ /app/${fileName} -o /app/${jobId}.out || exit 100; timeout 5s /app/${jobId}.out < /app/${tempInputFileName}`
      : `g++ /app/${fileName} -o /app/${jobId}.out || exit 100; timeout 5s /app/${jobId}.out`;

    const dockerCmd = `docker run --rm --network none --memory="256m" --cpus="0.5" -v "${codesDir}:/app" cpp-judge-sandbox sh -c "${innerCmd}"`;

    return await new Promise((resolve, reject) => {
      exec(dockerCmd, { timeout: 10000 }, (err, stdout, stderr) => {
        if (err) {
          const execErr = new Error(stderr || err.message);
          execErr.code = err.code;
          execErr.killed = err.killed;

          if (err.killed || err.code === 124) {
            execErr.errorType = 'TLE';
          } else if (err.code === 100 && !fs.existsSync(outFilePath)) {
            execErr.errorType = 'CE';
          } else {
            execErr.errorType = 'RE';
          }

          return reject(execErr);
        }
        return resolve(stdout);
      });
    });
  } finally {
    const filesToClean = hasInput ? [outFilePath, tempInputFilePath] : [outFilePath];
    await Promise.all(
      filesToClean.map((target) =>
        fs.promises.unlink(target).catch((cleanupErr) => {
          if (cleanupErr.code !== 'ENOENT') {
            console.error(`Failed to remove temp file ${target}:`, cleanupErr);
          }
        })
      )
    );
  }
}

module.exports = executeCpp;
