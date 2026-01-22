const { execSync } = require('child_process');

try {
  const result = execSync('python3 get_feature_59.py', { encoding: 'utf8' });
  console.log(result);
} catch (error) {
  // Try python instead of python3
  try {
    const result = execSync('python get_feature_59.py', { encoding: 'utf8' });
    console.log(result);
  } catch (error2) {
    console.error('Both python3 and python failed');
    console.error('Error1:', error.message);
    console.error('Error2:', error2.message);
  }
}
