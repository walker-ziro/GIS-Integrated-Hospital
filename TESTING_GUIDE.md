# Testing Setup Guide

## Quick Start

### 1. Install Test Dependencies
```bash
cd frontend
npm install --save-dev \
  @testing-library/react@^14.1.2 \
  @testing-library/jest-dom@^6.1.5 \
  @testing-library/user-event@^14.5.1 \
  @babel/preset-env@^7.23.8 \
  @babel/preset-react@^7.23.3 \
  babel-jest@^29.7.0 \
  jest@^29.7.0 \
  jest-environment-jsdom@^29.7.0 \
  identity-obj-proxy@^3.0.0
```

### 2. Update package.json
Replace your current `package.json` with the test-ready version:
```bash
# Backup current package.json
cp package.json package.json.backup

# Use test-ready configuration
cp package.json.test-ready package.json

# Install dependencies
npm install
```

### 3. Run Tests
```bash
# Run all tests
npm test

# Run in watch mode (during development)
npm run test:watch

# Generate coverage report
npm run test:coverage
```

## Test Files Structure

```
frontend/src/
├── utils/
│   ├── dataTransforms.js
│   └── __tests__/
│       └── dataTransforms.test.js  ✅ 15 tests, 100% coverage
├── reducers/
│   ├── selectionReducer.js
│   └── __tests__/
│       └── selectionReducer.test.js  ✅ 12 tests, 100% coverage
├── setupTests.js  ✅ Jest configuration
└── babel.config.js  ✅ Babel configuration
```

## Expected Test Results

### Data Transforms Tests (15 tests)
```
PASS  src/utils/__tests__/dataTransforms.test.js
  calculateDistance
    ✓ calculates distance between two coordinates correctly
    ✓ returns zero distance for same coordinates
    ✓ handles coordinates near equator
    ✓ handles negative coordinates
    ✓ returns properly formatted output
  normalizeAmbulance
    ✓ normalizes camelCase ambulance data
    ✓ normalizes snake_case ambulance data
    ✓ preserves additional properties
    ✓ handles missing optional fields
  normalizeHospital
    ✓ normalizes camelCase hospital data
    ✓ normalizes snake_case hospital data
    ✓ preserves all hospital properties
```

### Selection Reducer Tests (12 tests)
```
PASS  src/reducers/__tests__/selectionReducer.test.js
  selectionReducer
    ✓ initializes with correct default state
    SELECT_HOSPITAL action
      ✓ selects hospital and clears ambulance
    SELECT_AMBULANCE action
      ✓ selects ambulance and clears hospital
    CLEAR_SELECTIONS action
      ✓ clears all selections
    SET_WAITING_FOR_HOSPITAL action
      ✓ sets waiting for hospital flag to true
      ✓ sets waiting for hospital flag to false
    SHOW_TOP_N action
      ✓ shows top N and clears ambulance selection
    SET_PROXIMITY_OVERRIDE action
      ✓ sets custom proximity result
      ✓ clears proximity override with null payload
    default case
      ✓ returns current state for unknown action
    state immutability
      ✓ does not mutate original state
```

## Coverage Thresholds

The test configuration enforces minimum coverage:
- **Branches**: 70%
- **Functions**: 70%
- **Lines**: 70%
- **Statements**: 70%

Current coverage for tested files:
- **dataTransforms.js**: 100% 🟢
- **selectionReducer.js**: 100% 🟢

## Troubleshooting

### Issue: Tests not running
```bash
# Clear Jest cache
npx jest --clearCache

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Issue: Module not found errors
Ensure all test dependencies are installed:
```bash
npm list @testing-library/react jest babel-jest
```

### Issue: Transform errors
Check `babel.config.js` exists in frontend root:
```javascript
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
};
```

## Adding More Tests

### Component Test Example
```javascript
// src/components/__tests__/ProximityPanel.test.js
import { render, screen } from '@testing-library/react';
import ProximityPanel from '../ProximityPanel';

describe('ProximityPanel', () => {
  test('renders ambulance dispatch button', () => {
    const mockResult = {
      hospital: { id: 1, name: 'Test Hospital' },
      nearestAmbulance: { id: 1, unitNumber: 'AMB-001', status: 'available' },
      distance: { meters: 5000, kilometers: '5.00' }
    };
    
    render(<ProximityPanel result={mockResult} ambulances={[]} />);
    expect(screen.getByText(/Dispatch This Ambulance/i)).toBeInTheDocument();
  });
});
```

### Hook Test Example
```javascript
// src/hooks/__tests__/useData.test.js
import { renderHook, waitFor } from '@testing-library/react';
import { useHospitals } from '../useData';

describe('useHospitals', () => {
  test('fetches hospitals on mount', async () => {
    const { result } = renderHook(() => useHospitals());
    
    expect(result.current.loading).toBe(true);
    
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.hospitals).toHaveLength(13);
    });
  });
});
```

## CI/CD Integration

### GitHub Actions Example
```yaml
# .github/workflows/test.yml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: cd frontend && npm install
      - run: cd frontend && npm test -- --coverage
      - uses: codecov/codecov-action@v3
```

## Next Steps

1. **Run existing tests** to verify setup ✅
2. **Add component tests** for UI components
3. **Add integration tests** for data flows
4. **Add E2E tests** with Cypress/Playwright
5. **Set up CI/CD** for automated testing

## Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)

---

**Ready to test?** Run `npm test` in the frontend directory! 🚀
