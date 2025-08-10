import React from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../../../shared/components/ui'
import { CreditCard, Calendar, Package, AlertCircle, DollarSign, Info } from 'lucide-react'
import { useUserData } from '../../../../contexts/UserDataContext'

export const PaymentsTab: React.FC = () => {
  const { student } = useUserData()

  return (
    <div className="space-y-6">
      {/* Current Monthly Fee */}
      {student?.admissionStatus === 'approved' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center text-green-600">
              <DollarSign className="w-5 h-5 mr-2" />
              Your Monthly Fee
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-green-50 border border-green-200 rounded-lg p-6">
              <div className="text-center">
                <div className="text-4xl font-bold text-green-600 mb-2">
                  ₹{student.monthlyAmount ? student.monthlyAmount.toLocaleString() : '0'}
                </div>
                <p className="text-green-800 font-medium">Monthly Transportation Fee</p>
                <p className="text-green-700 text-sm mt-1">
                  Assigned by school administration
                </p>
                {student.monthlyAmount && (
                  <div className="mt-4 p-3 bg-white rounded-lg border border-green-200">
                    <div className="flex items-center justify-center space-x-2 text-sm text-green-700">
                      <Info className="w-4 h-4" />
                      <span>This amount is set by your school admin and can be updated anytime</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment Notice */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center text-yellow-600">
            <AlertCircle className="w-5 h-5 mr-2" />
            Payment System Notice
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-yellow-800">
              Online payment functionality is currently being developed. Please contact the school administration for payment-related inquiries.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Payment Information */}
      {student?.admissionStatus === 'approved' && student?.monthlyAmount && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <CreditCard className="w-5 h-5 mr-2" />
              Payment Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Payment Details</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Monthly Fee:</span>
                      <span className="font-medium">₹{student.monthlyAmount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Payment Method:</span>
                      <span className="font-medium">Contact School</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Due Date:</span>
                      <span className="font-medium">Monthly</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Contact Information</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">School:</span>
                      <span className="font-medium">{student.school}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Guardian:</span>
                      <span className="font-medium">{student.guardianName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Phone:</span>
                      <span className="font-medium">{student.guardianPhone}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment History Placeholder */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="w-5 h-5 mr-2" />
            Payment History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <CreditCard className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Payment History</h3>
            <p className="text-gray-600">
              Payment history will be available once the payment system is fully implemented.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
} 