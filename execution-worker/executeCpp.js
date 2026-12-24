const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

async function executeCpp(filePath, input = '') {
  const resolvedPath = path.resolve(filePath);
  const codesDir = path.dirname(resolvedPath);
  const fileName = path.basename(resolvedPath);

  if (!/^[a-zA-Z0-9._-]+$/.test(fileName)) {
    throw new Error(`Invalid source filename: ${fileName}`);
  }

  const jobId = path.parse(fileName).name;
  const outFilePath = path.join(codesDir, `${jobId}.out`);
  const hasInput = input !== undefined && input !== null && String(input).length > 0;
  const inputFileName = `${jobId}.txt`;
  const inputFilePath = path.join(codesDir, inputFileName);

  try {
    if (hasInput) {
      await fs.promises.writeFile(inputFilePath, String(input), 'utf8');
    }

    const innerCmd = hasInput
      ? `g++ /app/${fileName} -o /app/${jobId}.out && timeout 5s /app/${jobId}.out < /app/${inputFileName}`
      : `g++ /app/${fileName} -o /app/${jobId}.out && timeout 5s /app/${jobId}.out`;

    const dockerCmd = `docker run --rm --network none --memory="256m" --cpus="0.5" -v "${codesDir}:/app" cpp-judge-sandbox sh -c "${innerCmd}"`;

    return await new Promise((resolve, reject) => {
      exec(dockerCmd, { timeout: 10000 }, (err, stdout, stderr) => {
        if (err) {
          return reject(new Error(stderr || err.message));
        }
        return resolve(stdout);
      });
    });
  } finally {
    const filesToClean = hasInput ? [outFilePath, inputFilePath] : [outFilePath];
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
