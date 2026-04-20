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
      const pythonProcess = spawn(pythonExecutable, [scriptPath]);
      let dataString = '';

      pythonProcess.stdout.on('data', (data) => {
        dataString += data.toString();
      });

      pythonProcess.stderr.on('data', (data) => {
        console.error('Python Error: ' + data.toString());
      });

      pythonProcess.on('close', () => {
        try {
          // Output might contain other prints, let's find the valid JSON object
          const jsonMatch = dataString.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const result = JSON.parse(jsonMatch[0]);
            resolve(NextResponse.json(result));
          } else {
             resolve(NextResponse.json({ error: 'Failed to parse JSON', details: dataString }, { status: 500 }));
          }
        } catch (e) {
          resolve(NextResponse.json({ error: 'Parse Exception', details: dataString }, { status: 500 }));
        }
      });

      // Write to process stdin
      pythonProcess.stdin.write(JSON.stringify({ image }));
      pythonProcess.stdin.end();
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
