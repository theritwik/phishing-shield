# Playwright Sandbox Testing

This directory contains comprehensive tests for the Playwright-based sandbox implementation used in the Phishing Shield project.

## Test Structure

### `sandbox-playwright.test.ts`
Comprehensive test suite covering all aspects of the Playwright sandbox:

- **Browser Initialization**: Tests hardened browser creation, Docker environment handling, and cleanup procedures
- **URL Probing**: Tests basic probing functionality, HTML analysis, and screenshot capture
- **Security Features**: Tests timeout handling, file:// URL blocking, and error monitoring
- **DOM Analysis**: Tests detection of password fields, suspicious keywords, and inline JavaScript handlers
- **Performance**: Tests execution timing and concurrent probe handling
- **Error Handling**: Tests graceful failure handling and recovery

## Running Tests

```bash
# Install dependencies
cd tests
npm install

# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run only sandbox tests
npm run test:sandbox

# Run tests once (no watch mode)
npm run test:run
```

## Test Configuration

The test suite uses Vitest with the following configuration:

- **Environment**: Node.js
- **Timeout**: 30 seconds (to accommodate browser startup and page loading)
- **Execution**: Sequential (to avoid resource conflicts with multiple browser instances)
- **Coverage**: V8 provider with text, JSON, and HTML reports

## Test Data

Tests use `data:` URLs to avoid external dependencies and ensure consistent, reproducible results. This includes:

- Simple HTML pages for basic functionality
- Forms with password fields for security analysis
- Pages with suspicious keywords for phishing detection
- JavaScript-heavy pages for inline handler detection

## Docker Testing

The test suite includes Docker environment simulation by setting the `DOCKER_CONTAINER` environment variable. This ensures the sandbox works correctly in both local and containerized environments.

## Security Validation

Tests validate all security features:

- Hardened Chrome flags are applied
- File:// URLs are blocked
- Timeouts are enforced
- Popups are blocked
- Console errors are monitored
- DOM content is sanitized

## Performance Benchmarks

Tests include performance validation to ensure:

- Probes complete within reasonable timeframes
- Multiple concurrent probes can be handled
- Memory and resource cleanup occurs properly
- Browser instances don't leak or accumulate

## Troubleshooting

### Common Issues

1. **Timeout Errors**: Increase test timeout if running on slower systems
2. **Browser Launch Failures**: Ensure Playwright browsers are installed (`npx playwright install chromium`)
3. **Permission Errors**: Ensure write permissions for temporary directories
4. **Port Conflicts**: Tests use random temp directories to avoid conflicts

### Docker Testing

To test Docker functionality locally:

```bash
# Set Docker environment
export DOCKER_CONTAINER=true

# Run tests
npm test

# Unset environment
unset DOCKER_CONTAINER
```

## Test Coverage

The test suite aims for comprehensive coverage of:

- All public methods and interfaces
- Error conditions and edge cases
- Security features and hardening
- Performance characteristics
- Docker compatibility
- Resource cleanup and memory management

## Contributing

When adding new features to the sandbox:

1. Add corresponding tests for new functionality
2. Include both success and failure scenarios
3. Test performance implications
4. Validate security aspects
5. Ensure Docker compatibility
6. Update documentation as needed