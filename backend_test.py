import requests
import sys
import json
from datetime import datetime

class AlumniAPITester:
    def __init__(self, base_url="https://member-tracker-ksh.preview.emergentagent.com"):
        self.base_url = base_url
        self.session = requests.Session()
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
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = self.session.get(url, headers=test_headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            if not success:
                details += f", Expected: {expected_status}"
                try:
                    error_data = response.json()
                    details += f", Error: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f", Response: {response.text[:100]}"

            self.log_test(name, success, details)
            return success, response.json() if success and response.content else {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_auth_flow(self):
        """Test complete authentication flow"""
        print("\n🔐 Testing Authentication Flow...")
        
        # Test registration
        test_user_data = {
            "name": "Test User",
            "email": f"test_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "TestPass123!",
            "phone": "+254700000001",
            "role": "member"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        
        if not success:
            return False
            
        # Test login with admin credentials
        admin_login = {
            "email": "admin@ongangalumni.org",
            "password": "Admin@123"
        }
        
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data=admin_login
        )
        
        if not success:
            return False
            
        # Test get current user
        success, user_data = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        
        if success and user_data.get('role') == 'admin':
            self.admin_user = user_data
            return True
        return False

    def test_members_crud(self):
        """Test members CRUD operations"""
        print("\n👥 Testing Members CRUD...")
        
        # Create member
        member_data = {
            "name": "John Doe",
            "email": f"john_{datetime.now().strftime('%H%M%S')}@test.com",
            "phone": "+254700000002",
            "membership_id": f"MEM{datetime.now().strftime('%H%M%S')}",
            "join_date": "2024-01-15"
        }
        
        success, response = self.run_test(
            "Create Member",
            "POST",
            "members",
            200,
            data=member_data
        )
        
        if not success:
            return False
            
        member_id = response.get('id')
        self.test_member_id = member_id
        
        # Get all members
        success, members = self.run_test(
            "Get All Members",
            "GET",
            "members",
            200
        )
        
        # Get specific member
        success, member = self.run_test(
            "Get Specific Member",
            "GET",
            f"members/{member_id}",
            200
        )
        
        # Update member
        updated_data = {**member_data, "name": "John Doe Updated"}
        success, response = self.run_test(
            "Update Member",
            "PUT",
            f"members/{member_id}",
            200,
            data=updated_data
        )
        
        # Search members
        success, search_results = self.run_test(
            "Search Members",
            "GET",
            "members?search=John",
            200
        )
        
        return True

    def test_projects_crud(self):
        """Test projects CRUD operations"""
        print("\n📁 Testing Projects CRUD...")
        
        # Create project
        project_data = {
            "name": "Test Project",
            "description": "A test project for the alumni group",
            "target_amount": 50000.0,
            "deadline": "2024-12-31",
            "status": "active"
        }
        
        success, response = self.run_test(
            "Create Project",
            "POST",
            "projects",
            200,
            data=project_data
        )
        
        if not success:
            return False
            
        project_id = response.get('id')
        self.test_project_id = project_id
        
        # Get all projects
        success, projects = self.run_test(
            "Get All Projects",
            "GET",
            "projects",
            200
        )
        
        # Get specific project
        success, project = self.run_test(
            "Get Specific Project",
            "GET",
            f"projects/{project_id}",
            200
        )
        
        # Update project
        updated_data = {**project_data, "name": "Test Project Updated"}
        success, response = self.run_test(
            "Update Project",
            "PUT",
            f"projects/{project_id}",
            200,
            data=updated_data
        )
        
        return True

    def test_contributions_crud(self):
        """Test contributions CRUD operations"""
        print("\n💰 Testing Contributions CRUD...")
        
        if not hasattr(self, 'test_member_id') or not hasattr(self, 'test_project_id'):
            self.log_test("Contributions CRUD", False, "Missing member or project ID")
            return False
        
        # Create contribution
        contribution_data = {
            "member_id": self.test_member_id,
            "project_id": self.test_project_id,
            "amount": 5000.0,
            "payment_method": "M-Pesa",
            "reference_code": "MPESA123456",
            "date": "2024-01-20"
        }
        
        success, response = self.run_test(
            "Create Contribution",
            "POST",
            "contributions",
            200,
            data=contribution_data
        )
        
        if not success:
            return False
            
        contribution_id = response.get('id')
        
        # Get all contributions
        success, contributions = self.run_test(
            "Get All Contributions",
            "GET",
            "contributions",
            200
        )
        
        # Get contributions by member
        success, member_contributions = self.run_test(
            "Get Member Contributions",
            "GET",
            f"contributions?member_id={self.test_member_id}",
            200
        )
        
        # Get contributions by project
        success, project_contributions = self.run_test(
            "Get Project Contributions",
            "GET",
            f"contributions?project_id={self.test_project_id}",
            200
        )
        
        # Update contribution
        updated_data = {**contribution_data, "amount": 6000.0}
        success, response = self.run_test(
            "Update Contribution",
            "PUT",
            f"contributions/{contribution_id}",
            200,
            data=updated_data
        )
        
        return True

    def test_dashboard_endpoints(self):
        """Test dashboard analytics endpoints"""
        print("\n📊 Testing Dashboard Analytics...")
        
        # Get dashboard stats
        success, stats = self.run_test(
            "Get Dashboard Stats",
            "GET",
            "dashboard/stats",
            200
        )
        
        # Get top contributors
        success, contributors = self.run_test(
            "Get Top Contributors",
            "GET",
            "dashboard/top-contributors",
            200
        )
        
        # Get project contributions
        success, project_data = self.run_test(
            "Get Project Contributions",
            "GET",
            "dashboard/project-contributions",
            200
        )
        
        return True

    def test_reports_endpoints(self):
        """Test report generation endpoints"""
        print("\n📄 Testing Reports Generation...")
        
        # Test members CSV export
        try:
            response = self.session.get(f"{self.base_url}/api/reports/members-csv")
            success = response.status_code == 200 and 'text/csv' in response.headers.get('content-type', '')
            self.log_test("Members CSV Export", success, f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("Members CSV Export", False, f"Exception: {str(e)}")
        
        # Test contributions CSV export
        try:
            response = self.session.get(f"{self.base_url}/api/reports/contributions-csv")
            success = response.status_code == 200 and 'text/csv' in response.headers.get('content-type', '')
            self.log_test("Contributions CSV Export", success, f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("Contributions CSV Export", False, f"Exception: {str(e)}")
        
        # Test financial PDF export
        try:
            response = self.session.get(f"{self.base_url}/api/reports/financial-summary-pdf")
            success = response.status_code == 200 and 'application/pdf' in response.headers.get('content-type', '')
            self.log_test("Financial PDF Export", success, f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("Financial PDF Export", False, f"Exception: {str(e)}")
        
        return True

    def test_role_based_access(self):
        """Test role-based access control"""
        print("\n🔒 Testing Role-Based Access Control...")
        
        # Test member role restrictions
        member_login = {
            "email": f"test_{datetime.now().strftime('%H%M%S')}@test.com",
            "password": "TestPass123!"
        }
        
        # Register a member user
        member_data = {
            "name": "Member User",
            "email": member_login["email"],
            "password": member_login["password"],
            "phone": "+254700000003",
            "role": "member"
        }
        
        success, response = self.run_test(
            "Register Member User",
            "POST",
            "auth/register",
            200,
            data=member_data
        )
        
        if success:
            # Login as member
            success, response = self.run_test(
                "Member Login",
                "POST",
                "auth/login",
                200,
                data=member_login
            )
            
            if success:
                # Try to create project (should fail for member)
                project_data = {
                    "name": "Unauthorized Project",
                    "description": "This should fail",
                    "target_amount": 10000.0,
                    "deadline": "2024-12-31",
                    "status": "active"
                }
                
                success, response = self.run_test(
                    "Member Create Project (Should Fail)",
                    "POST",
                    "projects",
                    403,
                    data=project_data
                )
        
        # Login back as admin
        admin_login = {
            "email": "admin@ongangalumni.org",
            "password": "Admin@123"
        }
        
        self.run_test(
            "Re-login as Admin",
            "POST",
            "auth/login",
            200,
            data=admin_login
        )
        
        return True

    def cleanup_test_data(self):
        """Clean up test data"""
        print("\n🧹 Cleaning up test data...")
        
        # Delete test member
        if hasattr(self, 'test_member_id'):
            self.run_test(
                "Delete Test Member",
                "DELETE",
                f"members/{self.test_member_id}",
                200
            )
        
        # Delete test project (admin only)
        if hasattr(self, 'test_project_id'):
            self.run_test(
                "Delete Test Project",
                "DELETE",
                f"projects/{self.test_project_id}",
                200
            )

    def run_all_tests(self):
        """Run all tests"""
        print("🚀 Starting Alumni API Testing...")
        print(f"Testing against: {self.base_url}")
        
        # Test authentication first
        if not self.test_auth_flow():
            print("❌ Authentication failed, stopping tests")
            return False
        
        # Run all CRUD tests
        self.test_members_crud()
        self.test_projects_crud()
        self.test_contributions_crud()
        self.test_dashboard_endpoints()
        self.test_reports_endpoints()
        self.test_role_based_access()
        
        # Cleanup
        self.cleanup_test_data()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = AlumniAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())