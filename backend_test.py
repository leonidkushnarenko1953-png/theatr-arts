import requests
import sys
import json
from datetime import datetime

class TheatreAPITester:
    def __init__(self, base_url="https://theatre-arts.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            
            if success:
                try:
                    response_data = response.json()
                    self.log_test(name, True)
                    return True, response_data
                except:
                    self.log_test(name, True, "No JSON response")
                    return True, {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json().get('detail', '')
                    if error_detail:
                        error_msg += f" - {error_detail}"
                except:
                    pass
                self.log_test(name, False, error_msg)
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Request failed: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API endpoint", "GET", "", 200)

    def test_register(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        test_data = {
            "email": f"test_user_{timestamp}@example.com",
            "password": "TestPass123!",
            "name": f"Test User {timestamp}"
        }
        
        success, response = self.run_test(
            "User Registration", 
            "POST", 
            "auth/register", 
            200, 
            test_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_login(self):
        """Test user login with existing credentials"""
        # First register a user for login test
        timestamp = datetime.now().strftime('%H%M%S')
        register_data = {
            "email": f"login_test_{timestamp}@example.com",
            "password": "LoginTest123!",
            "name": f"Login Test {timestamp}"
        }
        
        # Register user
        reg_success, _ = self.run_test(
            "Register for login test", 
            "POST", 
            "auth/register", 
            200, 
            register_data
        )
        
        if not reg_success:
            return False
        
        # Now test login
        login_data = {
            "email": register_data["email"],
            "password": register_data["password"]
        }
        
        success, response = self.run_test(
            "User Login", 
            "POST", 
            "auth/login", 
            200, 
            login_data
        )
        
        if success and 'token' in response:
            # Keep the original token for other tests
            return True
        return False

    def test_get_current_user(self):
        """Test getting current user info"""
        if not self.token:
            self.log_test("Get Current User", False, "No token available")
            return False
        
        return self.run_test("Get Current User", "GET", "auth/me", 200)[0]

    def test_get_categories(self):
        """Test getting categories"""
        success, response = self.run_test("Get Categories", "GET", "categories", 200)
        
        if success and isinstance(response, list) and len(response) == 5:
            # Check if all expected categories are present
            category_ids = [cat.get('id') for cat in response]
            expected_categories = ['music', 'literature', 'mythology', 'directing', 'costumes']
            
            if all(cat_id in category_ids for cat_id in expected_categories):
                self.log_test("Categories content validation", True)
                return True
            else:
                self.log_test("Categories content validation", False, "Missing expected categories")
        
        return success

    def test_get_single_category(self):
        """Test getting a single category"""
        return self.run_test("Get Single Category", "GET", "categories/music", 200)[0]

    def test_create_question(self):
        """Test creating a question"""
        if not self.token:
            self.log_test("Create Question", False, "No token available")
            return False, None
        
        question_data = {
            "title": "Test Question for Music",
            "content": "This is a test question about musical arrangements and orchestration.",
            "category": "music"
        }
        
        success, response = self.run_test(
            "Create Question", 
            "POST", 
            "questions", 
            200, 
            question_data
        )
        
        if success and 'id' in response:
            return True, response['id']
        return False, None

    def test_get_questions(self):
        """Test getting questions"""
        if not self.token:
            self.log_test("Get Questions", False, "No token available")
            return False
        
        return self.run_test("Get Questions", "GET", "questions", 200)[0]

    def test_get_questions_by_category(self):
        """Test getting questions by category"""
        if not self.token:
            self.log_test("Get Questions by Category", False, "No token available")
            return False
        
        return self.run_test("Get Questions by Category", "GET", "questions?category=music", 200)[0]

    def test_update_question(self, question_id):
        """Test updating a question"""
        if not self.token or not question_id:
            self.log_test("Update Question", False, "No token or question ID available")
            return False
        
        update_data = {
            "title": "Updated Test Question",
            "content": "This is an updated test question content."
        }
        
        return self.run_test(
            "Update Question", 
            "PUT", 
            f"questions/{question_id}", 
            200, 
            update_data
        )[0]

    def test_get_single_question(self, question_id):
        """Test getting a single question"""
        if not self.token or not question_id:
            self.log_test("Get Single Question", False, "No token or question ID available")
            return False
        
        return self.run_test("Get Single Question", "GET", f"questions/{question_id}", 200)[0]

    def test_generate_ideas(self):
        """Test AI ideas generation"""
        if not self.token:
            self.log_test("Generate AI Ideas", False, "No token available")
            return False
        
        ideas_data = {
            "category": "music",
            "context": "I want to create a musical arrangement for a dramatic scene about love and loss in an opera."
        }
        
        success, response = self.run_test(
            "Generate AI Ideas", 
            "POST", 
            "generate-ideas", 
            200, 
            ideas_data
        )
        
        if success and 'ideas' in response and response['ideas']:
            self.log_test("AI Ideas content validation", True)
            return True
        elif success:
            self.log_test("AI Ideas content validation", False, "Empty ideas response")
        
        return success

    def test_delete_question(self, question_id):
        """Test deleting a question"""
        if not self.token or not question_id:
            self.log_test("Delete Question", False, "No token or question ID available")
            return False
        
        return self.run_test("Delete Question", "DELETE", f"questions/{question_id}", 200)[0]

    def run_all_tests(self):
        """Run all API tests"""
        print(f"🚀 Starting Theatre Arts API Tests")
        print(f"📍 Testing endpoint: {self.base_url}")
        print("=" * 50)
        
        # Test root endpoint
        self.test_root_endpoint()
        
        # Test authentication
        if not self.test_register():
            print("❌ Registration failed, stopping tests")
            return False
        
        self.test_login()
        self.test_get_current_user()
        
        # Test categories
        self.test_get_categories()
        self.test_get_single_category()
        
        # Test questions CRUD
        question_created, question_id = self.test_create_question()
        self.test_get_questions()
        self.test_get_questions_by_category()
        
        if question_created:
            self.test_get_single_question(question_id)
            self.test_update_question(question_id)
            
            # Test AI generation
            self.test_generate_ideas()
            
            # Clean up - delete the test question
            self.test_delete_question(question_id)
        
        # Print results
        print("=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed")
            failed_tests = [t for t in self.test_results if not t['success']]
            print("\nFailed tests:")
            for test in failed_tests:
                print(f"  - {test['test']}: {test['details']}")
            return False

def main():
    tester = TheatreAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())