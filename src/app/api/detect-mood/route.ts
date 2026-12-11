import { NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';

export async function POST(request: Request) {
  try {
    const { image } = await request.json();
    if (!image) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }

    const pythonExecutable = path.join(process.cwd(), 'python_model', 'venv', 'Scripts', 'python.exe');
    const scriptPath = path.join(process.cwd(), 'python_model', 'inference.py');

    return new Promise<NextResponse>((resolve) => {
      const pythonProcess = spawn(pythonExecutable, [scriptPath], { windowsHide: true });
      let output = '';
      let errorOutput = '';

      pythonProcess.stdout.on('data', (data) => {
        output += data.toString();
      });

      pythonProcess.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      pythonProcess.on('error', (error) => {
        console.error('Unable to start mood detector:', error);
        resolve(NextResponse.json(
          { error: 'Unable to start mood detection. Check the Python environment setup.' },
          { status: 500 }
        ));
      });

      pythonProcess.on('close', (exitCode) => {
        if (exitCode !== 0) {
          console.error('Mood detector exited with an error:', errorOutput);
          resolve(NextResponse.json(
            { error: 'Mood detection failed. Check the Python dependencies and model setup.' },
            { status: 500 }
          ));
          return;
        }

        try {
          const result: unknown = JSON.parse(output.trim());
          if (typeof result !== 'object' || result === null) {
            throw new Error('Mood detector output was not a JSON object.');
          }
          resolve(NextResponse.json(result));
        } catch (error) {
          console.error('Unable to parse mood detector output:', error, errorOutput, output);
          resolve(NextResponse.json(
            { error: 'Mood detector returned an invalid response. Please try again.' },
            { status: 500 }
          ));
        }
      });

      // Write to process stdin
      try {
        pythonProcess.stdin.write(JSON.stringify({ image }));
        pythonProcess.stdin.end();
      } catch (error) {
        console.error('Unable to send image to mood detector:', error);
        pythonProcess.kill();
        resolve(NextResponse.json(
          { error: 'Unable to send the image to mood detection. Please try again.' },
          { status: 500 }
        ));
      }
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
