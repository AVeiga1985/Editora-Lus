import subprocess
import os
import sys

os.chdir('C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus')

# Get the diff
result = subprocess.run([
    'git', 'diff', 'b66d200', '--',
    'worktrees/story-5-1-e05/app',
    'worktrees/story-5-1-e05/components',
    'worktrees/story-5-1-e05/lib',
    'worktrees/story-5-1-e05/actions',
    'worktrees/story-5-1-e05/supabase',
    'worktrees/story-5-1-e05/e2e',
    'worktrees/story-5-1-e05/scripts',
    'worktrees/story-5-1-e05/_bmad-output',
], capture_output=True, text=True)

print("Diff length:", len(result.stdout))
print("stderr:", result.stderr[:500] if result.stderr else 'none')
print("returncode:", result.returncode)

# Save to file
with open('C:/temp/story-5-1-e05.diff', 'w', encoding='utf-8') as f:
    f.write(result.stdout)

# Also get a summary
result2 = subprocess.run([
    'git', 'diff', '--stat', 'b66d200', '--',
    'worktrees/story-5-1-e05/app',
    'worktrees/story-5-1-e05/components',
    'worktrees/story-5-1-e05/lib',
    'worktrees/story-5-1-e05/actions',
    'worktrees/story-5-1-e05/supabase',
    'worktrees/story-5-1-e05/e2e',
    'worktrees/story-5-1-e05/scripts',
    'worktrees/story-5-1-e05/_bmad-output',
], capture_output=True, text=True)

print("\nStat:")
print(result2.stdout)
print(result2.stderr)